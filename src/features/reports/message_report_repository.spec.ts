import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { MessageReportRepository } from './message_report_repository.ts'
import type { CreateMessageReportInput } from './message_report_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_DATABASE_URL
const GUILD_ID = '900000000000000020'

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

function buildInput(overrides: Partial<CreateMessageReportInput> = {}): CreateMessageReportInput {
	return {
		guildId: GUILD_ID,
		messageId: '900000000000000021',
		channelId: '900000000000000022',
		authorUserId: '900000000000000023',
		reporterUserId: '900000000000000024',
		source: 'context_menu',
		...overrides,
	}
}

describe('MessageReportRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	let db: Kysely<UserbotDatabase>
	let repository: MessageReportRepository

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new MessageReportRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('message_reports').where('guild_id', '=', GUILD_ID).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('create enregistre le signalement avec son premier signaleur', async () => {
		const reportId = await repository.create(buildInput())
		assert.ok(reportId !== null)
		const report = await repository.findByMessageId('900000000000000021')
		assert.deepEqual(report, { id: reportId, reportMessageId: null, status: 'open' })
		const reporters = await repository.listReporters(reportId)
		assert.deepEqual(
			reporters.map((reporter) => reporter.userId),
			['900000000000000024'],
		)
	})

	test('create renvoie null si le message est déjà signalé (clé unique)', async () => {
		assert.ok((await repository.create(buildInput())) !== null)
		assert.equal(
			await repository.create(buildInput({ reporterUserId: '900000000000000025' })),
			null,
		)
	})

	test('addReporter déduplique le même utilisateur', async () => {
		const reportId = await repository.create(buildInput())
		assert.ok(reportId !== null)
		assert.equal(
			await repository.addReporter(reportId, '900000000000000024', 'reaction'),
			false,
		)
		assert.equal(await repository.addReporter(reportId, '900000000000000025', 'reaction'), true)
		assert.equal((await repository.listReporters(reportId)).length, 2)
	})

	test('setReportMessageId, setStatus puis delete', async () => {
		const reportId = await repository.create(buildInput())
		assert.ok(reportId !== null)
		await repository.setReportMessageId(reportId, '900000000000000030')
		await repository.setStatus(reportId, 'deleted')
		const report = await repository.findByMessageId('900000000000000021')
		assert.deepEqual(report, {
			id: reportId,
			reportMessageId: '900000000000000030',
			status: 'deleted',
		})
		await repository.delete(reportId)
		assert.equal(await repository.findByMessageId('900000000000000021'), null)
		assert.deepEqual(await repository.listReporters(reportId), [])
	})
})
