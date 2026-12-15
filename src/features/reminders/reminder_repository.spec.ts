import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect, sql } from 'kysely'
import { createPool } from 'mysql2'
import type { ReminderStatus } from '../../core/database/tables/reminders_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { ReminderRepository } from './reminder_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_DATABASE_URL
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

describe('ReminderRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	let db: Kysely<UserbotDatabase>
	let repository: ReminderRepository

	function create(
		overrides: {
			dueInMinutes?: number
			recurrenceSeconds?: number | null
			userId?: string
		} = {},
	): Promise<string> {
		return repository.create({
			guildId,
			userId: overrides.userId ?? 'u1',
			channelId: 'c1',
			content: 'test',
			dueAt: new Date(Date.now() + (overrides.dueInMinutes ?? -5) * MINUTE_MS),
			privateDelivery: true,
			recurrenceSeconds: overrides.recurrenceSeconds ?? null,
		})
	}

	function setStatus(id: string, status: ReminderStatus): Promise<unknown> {
		return db.updateTable('reminders').set({ status }).where('id', '=', id).execute()
	}

	function rowOf(id: string) {
		return db.selectFrom('reminders').selectAll().where('id', '=', id).executeTakeFirstOrThrow()
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new ReminderRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('reminders').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('listByUser montre les rappels en échec et abandonnés, pas les envoyés', async () => {
		const pending = await create({ dueInMinutes: 10 })
		const failed = await create({ dueInMinutes: 20 })
		const dead = await create({ dueInMinutes: 30 })
		const sent = await create({ dueInMinutes: 40 })
		await create({ dueInMinutes: 5, userId: 'u2' })
		await setStatus(failed, 'failed')
		await setStatus(dead, 'dead')
		await setStatus(sent, 'sent')
		const list = await repository.listByUser(guildId, 'u1')
		assert.deepEqual(
			list.map((item) => [item.id, item.status]),
			[
				[pending, 'pending'],
				[failed, 'failed'],
				[dead, 'dead'],
			],
		)
	})

	test('updateOwned ne modifie que les rappels pending ou failed du propriétaire', async () => {
		const id = await create({ dueInMinutes: 10, recurrenceSeconds: 3600 })
		const input = {
			id,
			guildId,
			userId: 'u1',
			channelId: 'c2',
			content: 'nouveau',
			dueAt: new Date(Date.now() + 30 * MINUTE_MS),
			privateDelivery: false,
			recurrenceSeconds: undefined,
		}
		assert.equal(await repository.updateOwned({ ...input, userId: 'u2' }), false)
		assert.equal(await repository.updateOwned(input), true)
		const row = await rowOf(id)
		assert.equal(row.content, 'nouveau')
		assert.equal(row.delivery_type, 'channel')
		// Répétition non renseignée : conservée.
		assert.equal(row.recurrence_seconds, '3600')

		assert.equal(await repository.updateOwned({ ...input, recurrenceSeconds: null }), true)
		assert.equal((await rowOf(id)).recurrence_seconds, null)

		for (const status of ['sent', 'dead', 'processing', 'cancelled'] as const) {
			await setStatus(id, status)
			assert.equal(await repository.updateOwned(input), false, status)
		}
		await setStatus(id, 'failed')
		assert.equal(await repository.updateOwned(input), true)
		assert.equal((await rowOf(id)).status, 'pending')
	})

	test('deleteOwned ne supprime que les rappels du propriétaire', async () => {
		const id = await create()
		assert.equal(await repository.deleteOwned(id, guildId, 'u2'), false)
		assert.equal(await repository.deleteOwned(id, guildId, 'u1'), true)
		assert.equal(await repository.deleteOwned(id, guildId, 'u1'), false)
	})

	test('claimDue ne prend que les rappels échus et ne les rend qu’une fois', async () => {
		const due = await create({ dueInMinutes: -5 })
		await create({ dueInMinutes: 30 })
		const claimed = (await repository.claimDue(50)).filter((item) => item.guildId === guildId)
		assert.deepEqual(
			claimed.map((item) => item.id),
			[due],
		)
		assert.equal((await rowOf(due)).status, 'processing')
		assert.equal(
			(await repository.claimDue(50)).filter((item) => item.guildId === guildId).length,
			0,
		)
	})

	test('un rappel en cours d’envoi depuis trop longtemps est repris', async () => {
		const id = await create({ dueInMinutes: -5 })
		await repository.claimDue(50)
		const old = new Date(Date.now() - 20 * MINUTE_MS)
		await sql`UPDATE reminders SET updated_at = ${old} WHERE id = ${id}`.execute(db)
		const claimed = (await repository.claimDue(50)).filter((item) => item.guildId === guildId)
		assert.deepEqual(
			claimed.map((item) => item.id),
			[id],
		)
	})

	test('markSent clôt un rappel simple', async () => {
		await create({ dueInMinutes: -5 })
		const [reminder] = (await repository.claimDue(50)).filter(
			(item) => item.guildId === guildId,
		)
		assert.ok(reminder !== undefined)
		await repository.markSent(reminder)
		const row = await rowOf(reminder.id)
		assert.equal(row.status, 'sent')
		assert.ok(row.sent_at !== null)
	})

	test('markSent replanifie un rappel récurrent sans dérive', async () => {
		const id = await create({ dueInMinutes: -90, recurrenceSeconds: 3600 })
		const [reminder] = (await repository.claimDue(50)).filter(
			(item) => item.guildId === guildId,
		)
		assert.ok(reminder !== undefined)
		const now = new Date()
		await repository.markSent(reminder, now)
		const row = await rowOf(id)
		assert.equal(row.status, 'pending')
		assert.equal(row.attempts, 0)
		// Échéance d'origine : maintenant − 90 min, période 1 h → prochaine échéance dans 30 min.
		const expected = reminder.dueAt.getTime() + 2 * 3600_000
		assert.equal(row.due_at.getTime(), expected)
		assert.ok(row.due_at.getTime() > now.getTime())
	})

	test('markFailed replanifie avec backoff puis abandonne au 5e échec', async () => {
		const id = await create({ dueInMinutes: -5 })
		for (let attempt = 1; attempt <= 5; attempt += 1) {
			await sql`UPDATE reminders SET next_attempt_at = NULL WHERE id = ${id}`.execute(db)
			const claimed = (await repository.claimDue(50)).filter((item) => item.id === id)
			assert.equal(claimed.length, 1, `essai ${attempt}`)
			await repository.markFailed(id, 'boom')
			const row = await rowOf(id)
			assert.equal(row.attempts, attempt)
			assert.equal(row.status, attempt === 5 ? 'dead' : 'failed')
			assert.equal(row.last_error, 'boom')
			assert.equal(row.next_attempt_at === null, attempt === 5)
		}
	})

	test('un rappel en échec n’est pas repris avant son prochain essai', async () => {
		const id = await create({ dueInMinutes: -5 })
		await repository.claimDue(50)
		await repository.markFailed(id, 'boom')
		assert.equal((await repository.claimDue(50)).filter((item) => item.id === id).length, 0)
	})
})
