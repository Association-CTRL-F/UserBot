import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { VoteRepository } from './vote_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_DATABASE_URL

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

describe('VoteRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	const messageId = `8${Date.now()}`
	let db: Kysely<UserbotDatabase>
	let repository: VoteRepository

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new VoteRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('poll_votes').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('un premier vote est compté sans choix précédent', async () => {
		const result = await repository.record({ guildId, messageId, userId: 'u1', choice: 'yes' })
		assert.equal(result.previousChoice, null)
		assert.deepEqual(result.counts, { yes: 1, wait: 0, no: 0 })
	})

	test('changer de vote remplace le précédent', async () => {
		await repository.record({ guildId, messageId, userId: 'u1', choice: 'yes' })
		const result = await repository.record({ guildId, messageId, userId: 'u1', choice: 'no' })
		assert.equal(result.previousChoice, 'yes')
		assert.deepEqual(result.counts, { yes: 0, wait: 0, no: 1 })
		const rows = await db
			.selectFrom('poll_votes')
			.selectAll()
			.where('guild_id', '=', guildId)
			.execute()
		assert.equal(rows.length, 1)
		assert.ok(rows[0]?.updated_at !== null)
	})

	test('compte les trois choix, par message', async () => {
		await repository.record({ guildId, messageId, userId: 'u1', choice: 'yes' })
		await repository.record({ guildId, messageId, userId: 'u2', choice: 'yes' })
		await repository.record({ guildId, messageId, userId: 'u3', choice: 'wait' })
		await repository.record({ guildId, messageId: `${messageId}1`, userId: 'u1', choice: 'no' })
		const result = await repository.record({ guildId, messageId, userId: 'u4', choice: 'no' })
		assert.deepEqual(result.counts, { yes: 2, wait: 1, no: 1 })
	})
})
