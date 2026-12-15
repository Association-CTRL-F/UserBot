import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect, sql } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { GiveawayRepository } from './giveaway_repository.ts'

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

describe('GiveawayRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	let db: Kysely<UserbotDatabase>
	let repository: GiveawayRepository

	function draft(): Promise<string> {
		return repository.createDraft({
			guildId,
			prize: 'Un prix',
			winnerCount: 2,
			channelId: 'c1',
			durationMs: 10 * MINUTE_MS,
			hostUserId: 'h1',
		})
	}

	async function running(endsInMinutes: number): Promise<string> {
		const id = await draft()
		const now = new Date()
		await repository.start({
			id,
			guildId,
			messageId: `m${id}`,
			startsAt: now,
			endsAt: new Date(now.getTime() + endsInMinutes * MINUTE_MS),
		})
		return id
	}

	async function statusOf(id: string): Promise<string> {
		return (
			await db
				.selectFrom('giveaways')
				.select('status')
				.where('id', '=', id)
				.executeTakeFirstOrThrow()
		).status
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new GiveawayRepository(db)
	})

	afterEach(async () => {
		await sql`DELETE FROM giveaway_winners WHERE giveaway_id IN (SELECT id FROM giveaways WHERE guild_id = ${guildId})`.execute(
			db,
		)
		await db.deleteFrom('giveaways').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('un brouillon se crée, se lit, se modifie et se supprime', async () => {
		const id = await draft()
		const giveaway = await repository.get(id, guildId)
		assert.equal(giveaway?.status, 'draft')
		assert.equal(giveaway.durationMs, 10 * MINUTE_MS)
		assert.deepEqual(giveaway.excludedUserIds, [])
		assert.equal(await repository.get(id, 'autre-serveur'), null)

		const input = {
			id,
			guildId,
			prize: 'Autre',
			winnerCount: 3,
			channelId: 'c2',
			durationMs: 60_000,
		}
		assert.equal(await repository.updateDraft({ ...input, guildId: 'autre-serveur' }), false)
		assert.equal(await repository.updateDraft(input), true)
		assert.equal((await repository.get(id, guildId))?.prize, 'Autre')

		assert.equal(await repository.deleteDraft(id, 'autre-serveur'), false)
		assert.equal(await repository.deleteDraft(id, guildId), true)
	})

	test('start, annulation et fin immédiate respectent le cycle de vie', async () => {
		const id = await running(30)
		assert.equal(await statusOf(id), 'running')
		assert.equal(await repository.deleteDraft(id, guildId), false)
		assert.equal(
			await repository.updateDraft({
				id,
				guildId,
				prize: 'x',
				winnerCount: 1,
				channelId: 'c',
				durationMs: 60_000,
			}),
			false,
		)
		assert.equal(await repository.endNow(id, 'autre-serveur'), false)
		assert.equal(await repository.endNow(id, guildId), true)
		assert.equal((await repository.claimDue(50)).filter((item) => item.id === id).length, 1)
		assert.equal(await repository.cancel(id, guildId), false)
	})

	test('claimDue ne prend que les giveaways échus, une seule fois', async () => {
		const due = await running(-5)
		await running(30)
		const claimed = (await repository.claimDue(50)).filter((item) => item.guildId === guildId)
		assert.deepEqual(
			claimed.map((item) => item.id),
			[due],
		)
		assert.equal(await statusOf(due), 'drawing')
		assert.equal(
			(await repository.claimDue(50)).filter((item) => item.guildId === guildId).length,
			0,
		)
	})

	test('un tirage interrompu depuis trop longtemps passe en erreur', async () => {
		const id = await running(-5)
		await repository.claimDue(50)
		const old = new Date(Date.now() - 20 * MINUTE_MS)
		await sql`UPDATE giveaways SET updated_at = ${old} WHERE id = ${id}`.execute(db)
		await repository.claimDue(50)
		assert.equal(await statusOf(id), 'failed')
	})

	test('finish enregistre les gagnants, puis un reroll les ajoute à la suite', async () => {
		const id = await running(-5)
		await repository.claimDue(50)
		assert.equal(await repository.finish(id, ['a', 'b'], ['a', 'b']), true)
		assert.equal(await statusOf(id), 'ended')
		// Une fois clos, le tirage ne se rejoue pas sans réservation.
		assert.equal(await repository.finish(id, ['z'], ['z']), false)

		const rerolled = await repository.claimForReroll(id, guildId)
		assert.deepEqual(rerolled?.excludedUserIds, ['a', 'b'])
		assert.equal(await statusOf(id), 'drawing')
		assert.equal(await repository.claimForReroll(id, guildId), null)
		assert.equal(await repository.finish(id, ['c'], ['a', 'b', 'c']), true)

		const winners = await db
			.selectFrom('giveaway_winners')
			.select(['user_id', 'position'])
			.where('giveaway_id', '=', id)
			.orderBy('position')
			.execute()
		assert.deepEqual(
			winners.map((row) => [row.user_id, row.position]),
			[
				['a', 1],
				['b', 2],
				['c', 3],
			],
		)
	})

	test('fail marque l’erreur et autorise un reroll', async () => {
		const id = await running(-5)
		await repository.claimDue(50)
		await repository.fail(id, 'boom')
		assert.equal(await statusOf(id), 'failed')
		assert.ok((await repository.claimForReroll(id, guildId)) !== null)
		assert.equal(await repository.claimForReroll(id, 'autre-serveur'), null)
	})
})
