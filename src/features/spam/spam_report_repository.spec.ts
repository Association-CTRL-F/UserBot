import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect, sql } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { SpamReportRepository } from './spam_report_repository.ts'
import type { CreateSpamReportInput } from './spam_report_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_DATABASE_URL
const DAY_MS = 24 * 60 * 60 * 1000

function connect(url: string): Kysely<UserbotDatabase> {
	return new Kysely<UserbotDatabase>({
		dialect: new MysqlDialect({
			pool: createPool({
				uri: url,
				charset: 'utf8mb4',
				timezone: 'Z',
				supportBigNumbers: true,
				bigNumberStrings: true,
				decimalNumbers: true,
				jsonStrings: true,
			}),
			onCreateConnection: async (connection) => {
				await connection.executeQuery(CompiledQuery.raw("SET time_zone = '+00:00'"))
			},
		}),
	})
}

function buildReportInput(overrides: Partial<CreateSpamReportInput> = {}): CreateSpamReportInput {
	return {
		reportId: `spam-test-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
		guildId: '900000000000000001',
		userId: '900000000000000002',
		reportMessageId: '900000000000000003',
		sanctionType: 'timeout',
		score: 0.96,
		explanation: {
			reasons: ['exact_text'],
			matchedChannelIds: ['1', '2', '3'],
			messageCount: 3,
		},
		...overrides,
	}
}

describe('SpamReportRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const reportIds: string[] = []
	let db: Kysely<UserbotDatabase>
	let repository: SpamReportRepository

	async function createReport(overrides: Partial<CreateSpamReportInput> = {}): Promise<string> {
		const input = buildReportInput(overrides)
		reportIds.push(input.reportId)
		await repository.create(input)
		return input.reportId
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new SpamReportRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('spam_reports').where('report_id', 'in', reportIds).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('create puis findByReportId renvoie le signalement avec score et explication', async () => {
		const reportId = await createReport()
		const report = await repository.findByReportId(reportId)
		assert.ok(report !== null)
		assert.equal(report.status, 'pending')
		assert.equal(report.sanctionType, 'timeout')
		assert.equal(report.score, 0.96)
		assert.deepEqual(report.explanation, {
			reasons: ['exact_text'],
			matchedChannelIds: ['1', '2', '3'],
			messageCount: 3,
		})
		assert.equal(report.handledBy, null)
	})

	test('findByReportId renvoie null pour un signalement inconnu', async () => {
		assert.equal(await repository.findByReportId('inconnu'), null)
	})

	test('une explication invalide en base est ignorée sans erreur', async () => {
		const reportId = await createReport()
		await db
			.updateTable('spam_reports')
			.set({ explanation: '{"reasons": 3}' })
			.where('report_id', '=', reportId)
			.execute()
		assert.equal((await repository.findByReportId(reportId))?.explanation, null)
	})

	test('resolve ne réussit qu’une seule fois', async () => {
		const reportId = await createReport()
		const results = await Promise.all([
			repository.resolve(reportId, 'banned', 'moderateur-1'),
			repository.resolve(reportId, 'lifted', 'moderateur-2'),
		])
		assert.deepEqual(results.toSorted(), [false, true])
		const report = await repository.findByReportId(reportId)
		assert.notEqual(report?.status, 'pending')
		assert.ok(report?.handledBy?.startsWith('moderateur-'))
	})

	test('reopen remet le signalement en attente pour un nouvel essai', async () => {
		const reportId = await createReport()
		assert.equal(await repository.resolve(reportId, 'banned', 'moderateur-1'), true)
		assert.equal(await repository.reopen(reportId, 'banned'), true)
		const report = await repository.findByReportId(reportId)
		assert.equal(report?.status, 'pending')
		assert.equal(report.handledBy, null)
		assert.equal(await repository.resolve(reportId, 'kept', 'moderateur-2'), true)
	})

	test('reopen ne touche pas un signalement dans un autre état', async () => {
		const reportId = await createReport()
		await repository.resolve(reportId, 'kept', 'moderateur-1')
		assert.equal(await repository.reopen(reportId, 'banned'), false)
		assert.equal((await repository.findByReportId(reportId))?.status, 'kept')
	})

	test('purgeHandledOlderThan supprime les signalements traités anciens uniquement', async () => {
		const oldHandled = await createReport()
		const oldPending = await createReport()
		const recentHandled = await createReport()
		await repository.resolve(oldHandled, 'kept', 'moderateur-1')
		await repository.resolve(recentHandled, 'kept', 'moderateur-1')
		// created_at n'est pas modifiable via le schéma typé : on antidate en SQL brut.
		const oldDate = new Date(Date.now() - 100 * DAY_MS)
		await sql`UPDATE spam_reports SET created_at = ${oldDate} WHERE report_id IN (${sql.join([oldHandled, oldPending])})`.execute(
			db,
		)

		const deleted = await repository.purgeHandledOlderThan(90)
		assert.ok(deleted >= 1)
		assert.equal(await repository.findByReportId(oldHandled), null)
		assert.ok((await repository.findByReportId(oldPending)) !== null)
		assert.ok((await repository.findByReportId(recentHandled)) !== null)
	})
})
