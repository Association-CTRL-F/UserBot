import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { AlertDuplicateError } from './alert_duplicate_error.ts'
import { AlertLimitReachedError } from './alert_limit_reached_error.ts'
import { AlertRepository } from './alert_repository.ts'
import { MAX_ALERTS_PER_USER } from './max_alerts_per_user.ts'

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

describe('AlertRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	const userId = '111111111111111111'
	let db: Kysely<UserbotDatabase>
	let repository: AlertRepository

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new AlertRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('user_alerts').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('create puis listByUser renvoie les alertes du membre dans l’ordre', async () => {
		await repository.create({ guildId, userId, triggerText: 'un' })
		await repository.create({ guildId, userId, triggerText: 'deux' })
		await repository.create({ guildId, userId: 'autre', triggerText: 'trois' })
		const alerts = await repository.listByUser(guildId, userId)
		assert.deepEqual(
			alerts.map((alert) => alert.triggerText),
			['un', 'deux'],
		)
		assert.equal((await repository.listActive(guildId)).length, 3)
	})

	test('create refuse un doublon pour le même membre', async () => {
		await repository.create({ guildId, userId, triggerText: 'un' })
		await assert.rejects(
			repository.create({ guildId, userId, triggerText: 'un' }),
			AlertDuplicateError,
		)
		await repository.create({ guildId, userId: 'autre', triggerText: 'un' })
	})

	test('create refuse au-delà de la limite par membre', async () => {
		for (let index = 0; index < MAX_ALERTS_PER_USER; index++) {
			await repository.create({ guildId, userId, triggerText: `texte${index}` })
		}
		await assert.rejects(
			repository.create({ guildId, userId, triggerText: 'en trop' }),
			AlertLimitReachedError,
		)
	})

	test('deleteOwned ne supprime que les alertes du membre', async () => {
		const id = await repository.create({ guildId, userId, triggerText: 'un' })
		assert.equal(await repository.deleteOwned(guildId, 'autre', id), false)
		assert.equal(await repository.deleteOwned(guildId, userId, id), true)
		assert.equal(await repository.deleteOwned(guildId, userId, id), false)
	})

	test('deleteAllByUser supprime toutes les alertes du membre et renvoie leur nombre', async () => {
		await repository.create({ guildId, userId, triggerText: 'un' })
		await repository.create({ guildId, userId, triggerText: 'deux' })
		await repository.create({ guildId, userId: 'autre', triggerText: 'un' })
		assert.equal(await repository.deleteAllByUser(guildId, userId), 2)
		assert.equal((await repository.listByUser(guildId, 'autre')).length, 1)
	})
})
