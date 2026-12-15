import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect, sql } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../../core/database/userbot_database.ts'
import { MuteRepository } from './mute_repository.ts'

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

describe('MuteRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	let db: Kysely<UserbotDatabase>
	let repository: MuteRepository

	function activate(userId: string, endsInMinutes: number): Promise<void> {
		return repository.activate({
			guildId,
			userId,
			moderatorUserId: 'moderateur',
			reason: 'test',
			startsAt: new Date(),
			endsAt: new Date(Date.now() + endsInMinutes * MINUTE_MS),
		})
	}

	function rowsOf(userId: string): Promise<readonly { status: string; attempts: number }[]> {
		return db
			.selectFrom('moderation_mutes')
			.select(['status', 'attempts'])
			.where('guild_id', '=', guildId)
			.where('user_id', '=', userId)
			.orderBy('id')
			.execute()
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new MuteRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('moderation_mutes').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('activate remplace le mute actif et conserve l’historique', async () => {
		await activate('u1', 10)
		await activate('u1', 20)
		assert.deepEqual(
			(await rowsOf('u1')).map((row) => row.status),
			['revoked', 'active'],
		)
		assert.ok((await repository.findActive(guildId, 'u1')) !== null)
	})

	test('revoke clôt le mute actif une seule fois', async () => {
		await activate('u1', 10)
		assert.equal(await repository.revoke(guildId, 'u1'), true)
		assert.equal(await repository.revoke(guildId, 'u1'), false)
		assert.equal(await repository.findActive(guildId, 'u1'), null)
	})

	test('claimExpired ne prend que les mutes échus et ne les rend qu’une fois', async () => {
		await activate('echu', -5)
		await activate('futur', 30)
		const claimed = await repository.claimExpired(10)
		assert.deepEqual(
			claimed.filter((mute) => mute.guildId === guildId).map((mute) => mute.userId),
			['echu'],
		)
		const [first] = claimed
		assert.ok(first !== undefined)
		assert.equal(await repository.isProcessing(first.id), true)
		assert.equal(
			(await repository.claimExpired(10)).filter((mute) => mute.guildId === guildId).length,
			0,
		)
	})

	test('un mute en cours de levée depuis trop longtemps est repris', async () => {
		await activate('u1', -5)
		await repository.claimExpired(10)
		const old = new Date(Date.now() - 20 * MINUTE_MS)
		await sql`UPDATE moderation_mutes SET updated_at = ${old} WHERE guild_id = ${guildId}`.execute(
			db,
		)
		const claimed = await repository.claimExpired(10)
		assert.equal(claimed.filter((mute) => mute.guildId === guildId).length, 1)
	})

	test('markExpired clôt la ligne et libère le slot du membre', async () => {
		await activate('u1', -5)
		const [mute] = (await repository.claimExpired(10)).filter((m) => m.guildId === guildId)
		assert.ok(mute !== undefined)
		await repository.markExpired(mute.id)
		assert.equal((await rowsOf('u1'))[0]?.status, 'expired')
		await activate('u1', 10)
		assert.ok((await repository.findActive(guildId, 'u1')) !== null)
	})

	test('markFailed replanifie avec backoff puis abandonne au 5e échec', async () => {
		await activate('u1', -5)
		for (let attempt = 1; attempt <= 5; attempt += 1) {
			await sql`UPDATE moderation_mutes SET next_attempt_at = NULL WHERE guild_id = ${guildId}`.execute(
				db,
			)
			const [mute] = (await repository.claimExpired(10)).filter((m) => m.guildId === guildId)
			assert.ok(mute !== undefined, `essai ${attempt}`)
			await repository.markFailed(mute.id, 'boom')
			const row = (await rowsOf('u1'))[0]
			assert.equal(row?.attempts, attempt)
			assert.equal(row.status, attempt === 5 ? 'failed' : 'active')
		}
		// Un échec replanifié n'est pas repris avant son prochain essai.
		await activate('u2', -5)
		const [mute] = (await repository.claimExpired(10)).filter((m) => m.userId === 'u2')
		assert.ok(mute !== undefined)
		await repository.markFailed(mute.id, 'boom')
		assert.equal((await repository.claimExpired(10)).filter((m) => m.userId === 'u2').length, 0)
	})
})
