import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../database/userbot_database.ts'
import { StoredConfigRepository } from './stored_config_repository.ts'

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

describe('StoredConfigRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	const actorId = '111111111111111111'
	let db: Kysely<UserbotDatabase>
	let repository: StoredConfigRepository

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new StoredConfigRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('guild_config').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('rien en base : null', async () => {
		assert.equal(await repository.find(guildId), null)
	})

	test('enregistre, remplace puis relit la configuration complète', async () => {
		const at = new Date('2026-12-15T18:00:00.123Z')
		await repository.save(
			guildId,
			{ richPresenceText: 'a', guild: { GUILD_ID: guildId } },
			actorId,
			at,
		)
		const config = { richPresenceText: 'é 🎉', guild: { GUILD_ID: guildId, ids: ['1', '2'] } }
		await repository.save(guildId, config, null, at)

		const stored = await repository.find(guildId)
		assert.deepEqual(stored?.config, config)
		assert.equal(stored.updatedBy, null)
		assert.equal(stored.updatedAt.getTime(), at.getTime())
	})

	test('supprime la configuration du seul serveur demandé', async () => {
		await repository.save(guildId, { a: 1 }, actorId, new Date())
		await repository.remove(guildId)
		assert.equal(await repository.find(guildId), null)
	})
})
