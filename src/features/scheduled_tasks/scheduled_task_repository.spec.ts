import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect, sql } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { ScheduledTaskRepository } from './scheduled_task_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_DATABASE_URL
const GUILD_ID = '900000000000000010'
const MINUTE_MS = 60_000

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

describe('ScheduledTaskRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	let db: Kysely<UserbotDatabase>
	let repository: ScheduledTaskRepository

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new ScheduledTaskRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('scheduled_tasks').where('guild_id', '=', GUILD_ID).execute()
	})

	after(async () => {
		await db.destroy()
	})

	function scheduleIn(
		targetId: string,
		offsetMs: number,
		payload: Record<string, unknown> | null = null,
	) {
		return repository.schedule({
			guildId: GUILD_ID,
			type: 'slowmode_end',
			targetId,
			dueAt: new Date(Date.now() + offsetMs),
			payload,
		})
	}

	test('claimDue ne renvoie que les tâches échues, une seule fois', async () => {
		await scheduleIn('1', -MINUTE_MS, { rateLimitPerUser: 5 })
		await scheduleIn('2', 10 * MINUTE_MS)
		const first = await repository.claimDue(10)
		assert.deepEqual(
			first.map((task) => task.targetId),
			['1'],
		)
		assert.equal(first[0]?.rawPayload, '{"rateLimitPerUser":5}')
		assert.deepEqual(await repository.claimDue(10), [])
	})

	test('schedule remplace la tâche existante et la réinitialise', async () => {
		await scheduleIn('1', -MINUTE_MS)
		const [claimed] = await repository.claimDue(10)
		assert.ok(claimed)
		await repository.fail(claimed.id, 'boum')
		await scheduleIn('1', -MINUTE_MS, { rateLimitPerUser: 9 })
		const rows = await db
			.selectFrom('scheduled_tasks')
			.selectAll()
			.where('guild_id', '=', GUILD_ID)
			.execute()
		const [row] = rows
		assert.equal(rows.length, 1)
		assert.ok(row)
		assert.deepEqual([row.status, row.attempts, row.last_error], ['pending', 0, null])
	})

	test('scheduleIfAbsent ne touche pas une tâche déjà planifiée', async () => {
		await scheduleIn('1', 10 * MINUTE_MS)
		const input = {
			guildId: GUILD_ID,
			type: 'slowmode_end',
			targetId: '1',
			dueAt: new Date(Date.now() - MINUTE_MS),
			payload: null,
		} as const
		assert.equal(await repository.scheduleIfAbsent(input), false)
		assert.deepEqual(await repository.claimDue(10), [])
		assert.equal(await repository.scheduleIfAbsent({ ...input, targetId: '2' }), true)
		const claimed = await repository.claimDue(10)
		assert.deepEqual(
			claimed.map((task) => task.targetId),
			['2'],
		)
	})

	test('cancel supprime la tâche', async () => {
		await scheduleIn('1', -MINUTE_MS)
		assert.equal(await repository.cancel(GUILD_ID, 'slowmode_end', '1'), true)
		assert.equal(await repository.cancel(GUILD_ID, 'slowmode_end', '1'), false)
		assert.deepEqual(await repository.claimDue(10), [])
	})

	test('complete supprime une tâche en cours de traitement', async () => {
		await scheduleIn('1', -MINUTE_MS)
		const [claimed] = await repository.claimDue(10)
		assert.ok(claimed)
		await repository.complete(claimed.id)
		const rows = await db
			.selectFrom('scheduled_tasks')
			.selectAll()
			.where('guild_id', '=', GUILD_ID)
			.execute()
		assert.equal(rows.length, 0)
	})

	test('fail reporte la tâche avec un délai puis la marque failed au 5e échec', async () => {
		await scheduleIn('1', -MINUTE_MS)
		const [claimed] = await repository.claimDue(10)
		assert.ok(claimed)
		await repository.fail(claimed.id, 'boum')
		let row = await db
			.selectFrom('scheduled_tasks')
			.selectAll()
			.where('id', '=', claimed.id)
			.executeTakeFirstOrThrow()
		assert.equal(row.status, 'pending')
		assert.equal(row.attempts, 1)
		assert.equal(row.last_error, 'boum')
		assert.ok(row.next_attempt_at && row.next_attempt_at.getTime() > Date.now())
		assert.deepEqual(await repository.claimDue(10), [])

		await db
			.updateTable('scheduled_tasks')
			.set({ status: 'processing', attempts: 4 })
			.where('id', '=', claimed.id)
			.execute()
		await repository.fail(claimed.id, 'encore')
		row = await db
			.selectFrom('scheduled_tasks')
			.selectAll()
			.where('id', '=', claimed.id)
			.executeTakeFirstOrThrow()
		assert.equal(row.status, 'failed')
		assert.equal(row.attempts, 5)
	})

	test('une tâche processing restée bloquée plus de 15 minutes est récupérée', async () => {
		await scheduleIn('1', -MINUTE_MS)
		const [claimed] = await repository.claimDue(10)
		assert.ok(claimed)
		assert.deepEqual(await repository.claimDue(10), [])
		await db
			.updateTable('scheduled_tasks')
			.set({ status: 'processing', updated_at: sql`now(3) - interval 20 minute` })
			.where('id', '=', claimed.id)
			.execute()
		const recovered = await repository.claimDue(10)
		assert.equal(recovered.length, 1)
	})
})
