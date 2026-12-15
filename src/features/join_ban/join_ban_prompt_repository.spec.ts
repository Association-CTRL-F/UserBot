import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect, sql } from 'kysely'
import { createPool } from 'mysql2'
import type { JoinBanPromptStatus } from '../../core/database/tables/join_ban_prompts_table.ts'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { JoinBanPromptRepository } from './join_ban_prompt_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_DATABASE_URL
const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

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

describe('JoinBanPromptRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	let db: Kysely<UserbotDatabase>
	let repository: JoinBanPromptRepository
	let counter = 0

	async function create(expiresInMinutes = 60): Promise<string> {
		counter += 1
		const messageId = `${guildId}${counter}`
		await repository.create({
			messageId,
			guildId,
			channelId: 'c1',
			userId: 'u1',
			expiresAt: new Date(Date.now() + expiresInMinutes * MINUTE_MS),
		})
		return messageId
	}

	async function setState(
		messageId: string,
		status: JoinBanPromptStatus,
		expiresInMinutes: number,
		updatedDaysAgo = 0,
	): Promise<void> {
		await db
			.updateTable('join_ban_prompts')
			.set({ status, expires_at: new Date(Date.now() + expiresInMinutes * MINUTE_MS) })
			.where('message_id', '=', messageId)
			.execute()
		// `updated_at` n'est pas modifiable via Kysely (colonne gérée par la base).
		const updatedAt = new Date(Date.now() - updatedDaysAgo * DAY_MS)
		await sql`UPDATE join_ban_prompts SET updated_at = ${updatedAt} WHERE message_id = ${messageId}`.execute(
			db,
		)
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new JoinBanPromptRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('join_ban_prompts').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('findActive trouve une proposition en attente et ignore les autres', async () => {
		const watching = await create()
		const expired = await create()
		const done = await create()
		await setState(expired, 'watching', -1)
		await setState(done, 'done', 60)
		assert.equal((await repository.findActive(watching))?.status, 'watching')
		assert.equal(await repository.findActive(expired), null)
		assert.equal(await repository.findActive(done), null)
		assert.equal(await repository.findActive('inconnu'), null)
	})

	test('startConfirmation ne réussit que pour le premier modérateur', async () => {
		const messageId = await create()
		const endsAt = new Date(Date.now() + 5 * MINUTE_MS)
		assert.equal(await repository.startConfirmation(messageId, '🔨', 'm1', endsAt), true)
		assert.equal(await repository.startConfirmation(messageId, '🧹', 'm2', endsAt), false)
		const prompt = await repository.findActive(messageId)
		assert.equal(prompt?.status, 'confirming')
		assert.equal(prompt.selectedEmoji, '🔨')
		assert.equal(prompt.moderatorUserId, 'm1')
	})

	test('markDone est réservé au modérateur choisi et ne passe qu’une fois', async () => {
		const messageId = await create()
		assert.equal(await repository.markDone(messageId, 'm1'), false)
		await repository.startConfirmation(
			messageId,
			'🔨',
			'm1',
			new Date(Date.now() + 5 * MINUTE_MS),
		)
		assert.equal(await repository.markDone(messageId, 'm2'), false)
		assert.equal(await repository.markDone(messageId, 'm1'), true)
		assert.equal(await repository.markDone(messageId, 'm1'), false)
	})

	test('listDue et markExpired ne traitent que les phases échues', async () => {
		const due = await create()
		const confirmingDue = await create()
		const notDue = await create()
		await setState(due, 'watching', -1)
		await setState(confirmingDue, 'confirming', -1)
		const dueIds = (await repository.listDue(50))
			.filter((prompt) => prompt.guildId === guildId)
			.map((prompt) => prompt.messageId)
			.sort()
		assert.deepEqual(dueIds, [due, confirmingDue].sort())
		assert.equal(await repository.markExpired(notDue, 'watching'), false)
		assert.equal(await repository.markExpired(due, 'confirming'), false)
		assert.equal(await repository.markExpired(due, 'watching'), true)
		assert.equal(await repository.markExpired(due, 'watching'), false)
	})

	test('purgeFinishedOlderThan supprime seulement les terminées anciennes', async () => {
		const oldDone = await create()
		const oldExpired = await create()
		const recentDone = await create()
		const oldWatching = await create()
		await setState(oldDone, 'done', 60, 100)
		await setState(oldExpired, 'expired', -60, 100)
		await setState(recentDone, 'done', 60, 1)
		await setState(oldWatching, 'watching', 60, 100)
		assert.ok((await repository.purgeFinishedOlderThan(90)) >= 2)
		const left = await db
			.selectFrom('join_ban_prompts')
			.select('message_id')
			.where('guild_id', '=', guildId)
			.execute()
		assert.deepEqual(left.map((row) => row.message_id).sort(), [recentDone, oldWatching].sort())
	})
})
