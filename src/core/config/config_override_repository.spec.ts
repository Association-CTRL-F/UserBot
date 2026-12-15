import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../database/userbot_database.ts'
import { ConfigOverrideRepository } from './config_override_repository.ts'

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
			}),
			onCreateConnection: async (connection) => {
				await connection.executeQuery(CompiledQuery.raw("SET time_zone = '+00:00'"))
			},
		}),
	})
}

describe('ConfigOverrideRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	const actorId = '111111111111111111'
	let db: Kysely<UserbotDatabase>
	let repository: ConfigOverrideRepository

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new ConfigOverrideRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('guild_config_overrides').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('enregistre, relit et remplace des valeurs JSON', async () => {
		const at = new Date('2026-12-15T18:00:00.123Z')
		await repository.save(
			guildId,
			{
				upserts: new Map<string, unknown>([
					['guild.channels.REPORT_CHANNEL_ID', '223456789012345678'],
					['guild.managers.VOICE_MANAGER_CHANNELS_IDS', ['1', '2']],
					['guild.roles.MUTED_ROLE_ID', null],
				]),
				deletes: [],
			},
			actorId,
			at,
		)
		await repository.save(
			guildId,
			{
				upserts: new Map([['guild.roles.MUTED_ROLE_ID', '323456789012345678']]),
				deletes: [],
			},
			null,
			at,
		)

		const rows = await repository.list(guildId)
		assert.deepEqual(
			rows.map((row) => [row.key, row.value, row.updatedBy]),
			[
				['guild.channels.REPORT_CHANNEL_ID', '223456789012345678', actorId],
				['guild.managers.VOICE_MANAGER_CHANNELS_IDS', ['1', '2'], actorId],
				['guild.roles.MUTED_ROLE_ID', '323456789012345678', null],
			],
		)
		assert.equal(rows[0]?.updatedAt.getTime(), at.getTime())
	})

	test('supprime les clés demandées et ne lit que le serveur voulu', async () => {
		const at = new Date()
		await repository.save(
			guildId,
			{
				upserts: new Map([
					['richPresenceText', 'a'],
					['timezone', 'Europe/Paris'],
				]),
				deletes: [],
			},
			actorId,
			at,
		)
		await repository.save(
			guildId,
			{ upserts: new Map(), deletes: ['richPresenceText'] },
			actorId,
			at,
		)

		assert.deepEqual(
			(await repository.list(guildId)).map((row) => row.key),
			['timezone'],
		)
		assert.deepEqual(await repository.list('8000000000000000000'), [])
	})
})
