import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { ModerationDatabase } from '../../../core/database/moderation_database.ts'
import { WarningRepository } from './warning_repository.ts'

const databaseUrl = process.env.USERBOT_TEST_MODERATION_DATABASE_URL

function connect(url: string): Kysely<ModerationDatabase> {
	return new Kysely<ModerationDatabase>({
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

describe('WarningRepository (base moderation de test)', { skip: databaseUrl === undefined }, () => {
	const discordId = `8${Date.now()}${Math.floor(Math.random() * 1000)}`
	let db: Kysely<ModerationDatabase>
	let repository: WarningRepository

	function create(reason: string, timestamp: number): Promise<void> {
		return repository.create({
			discordId,
			username: 'cible',
			avatar: null,
			executorId: '123456789012345678',
			executorUsername: 'modo',
			reason,
			preuve: null,
			timestamp,
		})
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new WarningRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('warnings_logs').where('discord_id', '=', discordId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('liste du plus récent au plus ancien et compte', async () => {
		await create('ancien', 1_700_000_000)
		await create('récent', 1_700_000_100)
		const warnings = await repository.listByDiscordId(discordId)
		assert.deepEqual(
			warnings.map((warning) => warning.reason),
			['récent', 'ancien'],
		)
		assert.equal(warnings[0]?.executorId, '123456789012345678')
		assert.equal(await repository.countByDiscordId(discordId), 2)
	})

	test('modifie, supprime et efface par membre', async () => {
		await create('a', 1_700_000_000)
		await create('b', 1_700_000_001)
		const [first] = await repository.listByDiscordId(discordId)
		assert.ok(first !== undefined)
		assert.equal(await repository.updateReason(first.id, 'corrigé'), true)
		assert.equal((await repository.findById(first.id))?.reason, 'corrigé')
		assert.equal(await repository.deleteById(first.id), true)
		assert.equal(await repository.deleteById(first.id), false)
		assert.equal(await repository.deleteByDiscordId(discordId), 1)
	})
})
