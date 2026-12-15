import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { TemporaryVoiceChannelRepository } from './temporary_voice_channel_repository.ts'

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

describe(
	'TemporaryVoiceChannelRepository (base réelle)',
	{ skip: databaseUrl === undefined },
	() => {
		const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
		let db: Kysely<UserbotDatabase>
		let repository: TemporaryVoiceChannelRepository

		before(() => {
			assert.ok(databaseUrl !== undefined)
			db = connect(databaseUrl)
			repository = new TemporaryVoiceChannelRepository(db)
		})

		afterEach(async () => {
			await db
				.deleteFrom('temporary_voice_channels')
				.where('guild_id', '=', guildId)
				.execute()
		})

		after(async () => {
			await db.destroy()
		})

		test('insère puis retrouve un salon sans association', async () => {
			await repository.insert(guildId, '111111111111111111', '222222222222222222')
			assert.deepEqual(await repository.findByChannelId(guildId, '111111111111111111'), {
				channelId: '111111111111111111',
				ownerUserId: '222222222222222222',
				pairedTextChannelId: null,
			})
			assert.equal(await repository.findByChannelId(guildId, '999999999999999999'), null)
		})

		test('l’association se fait par compare-and-set', async () => {
			await repository.insert(guildId, '111111111111111111', '222222222222222222')
			assert.equal(
				await repository.setPairedTextChannel(guildId, '111111111111111111', null, 'T1'),
				true,
			)
			// Un second /nomic simultané voit déjà une association : il perd la course.
			assert.equal(
				await repository.setPairedTextChannel(guildId, '111111111111111111', null, 'T2'),
				false,
			)
			assert.equal(
				(await repository.findByPairedTextChannelId(guildId, 'T1'))?.channelId,
				'111111111111111111',
			)
		})

		test('clearPairedTextChannel efface l’association', async () => {
			await repository.insert(guildId, '111111111111111111', '222222222222222222')
			await repository.setPairedTextChannel(guildId, '111111111111111111', null, 'T1')
			assert.equal(await repository.clearPairedTextChannel(guildId, 'T1'), true)
			assert.equal(await repository.clearPairedTextChannel(guildId, 'T1'), false)
			assert.equal(
				(await repository.findByChannelId(guildId, '111111111111111111'))
					?.pairedTextChannelId,
				null,
			)
		})

		test('listByGuild et delete', async () => {
			await repository.insert(guildId, '111111111111111111', '222222222222222222')
			await repository.insert(guildId, '333333333333333333', '222222222222222222')
			assert.equal((await repository.listByGuild(guildId)).length, 2)
			assert.equal(await repository.delete(guildId, '111111111111111111'), true)
			assert.equal(await repository.delete(guildId, '111111111111111111'), false)
			assert.equal((await repository.listByGuild(guildId)).length, 1)
		})
	},
)
