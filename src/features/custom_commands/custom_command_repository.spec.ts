import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { CompiledQuery, Kysely, MysqlDialect } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'
import type { CreateCustomCommandInput } from './custom_command_repository.ts'
import { CustomCommandTriggerConflictError } from './custom_command_trigger_conflict_error.ts'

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

describe('CustomCommandRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildId = `9${Date.now()}${Math.floor(Math.random() * 1000)}`
	let db: Kysely<UserbotDatabase>
	let repository: CustomCommandRepository

	function build(
		name: string,
		overrides: Partial<CreateCustomCommandInput> = {},
	): CreateCustomCommandInput {
		return {
			guildId,
			createdBy: '111111111111111111',
			name,
			aliases: [],
			isActive: true,
			content: `Contenu de ${name}`,
			buttonLabel: null,
			buttonUrl: null,
			...overrides,
		}
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new CustomCommandRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('custom_commands').where('guild_id', '=', guildId).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('create enregistre la commande, son nom et ses alias', async () => {
		const id = await repository.create(build('regles', { aliases: ['aide', 'faq'] }))
		const command = await repository.getById(id)
		assert.ok(command !== null)
		assert.equal(command.name, 'regles')
		assert.deepEqual(command.triggers, ['regles', 'aide', 'faq'])
		assert.equal(command.useCount, 0)
		assert.equal((await repository.findByTrigger(guildId, 'faq'))?.id, id)
		assert.equal(await repository.findByName(guildId, 'faq'), null)
		assert.equal((await repository.findByName(guildId, 'regles'))?.id, id)
	})

	test('create refuse un nom ou un alias déjà pris, en nommant le conflit', async () => {
		await repository.create(build('regles', { aliases: ['aide'] }))
		await assert.rejects(
			repository.create(build('aide')),
			(error) =>
				error instanceof CustomCommandTriggerConflictError && error.trigger === 'aide',
		)
		await assert.rejects(
			repository.create(build('autre', { aliases: ['regles'] })),
			(error) =>
				error instanceof CustomCommandTriggerConflictError && error.trigger === 'regles',
		)
		assert.equal(await repository.findByName(guildId, 'autre'), null)
	})

	test('update renomme la commande et remplace ses alias sans toucher à son activation', async () => {
		const id = await repository.create(build('regles', { aliases: ['aide'], isActive: false }))
		const updated = await repository.update(id, {
			...build('reglement', { aliases: ['regles'] }),
			updatedBy: '222222222222222222',
		})
		assert.equal(updated, true)
		const command = await repository.getById(id)
		assert.equal(command?.name, 'reglement')
		assert.deepEqual(command.triggers, ['reglement', 'regles'])
		assert.equal(command.isActive, false)
		assert.equal(command.updatedBy, '222222222222222222')
		assert.ok(command.updatedAt instanceof Date)
		assert.equal(await repository.findByTrigger(guildId, 'aide'), null)
	})

	test('update ignore ses propres noms mais refuse ceux des autres commandes', async () => {
		const id = await repository.create(build('regles', { aliases: ['aide'] }))
		await repository.create(build('faq'))
		const same = { ...build('regles', { aliases: ['aide'] }), updatedBy: '1' }
		assert.equal(await repository.update(id, same), true)
		await assert.rejects(
			repository.update(id, { ...same, aliases: ['faq'] }),
			CustomCommandTriggerConflictError,
		)
		assert.deepEqual((await repository.getById(id))?.triggers, ['regles', 'aide'])
	})

	test('update renvoie false pour une commande inconnue', async () => {
		assert.equal(
			await repository.update('999999999999', { ...build('x'), updatedBy: '1' }),
			false,
		)
	})

	test('setActive change l’activation et renvoie false pour une commande inconnue', async () => {
		const id = await repository.create(build('regles'))
		assert.equal(await repository.setActive(id, false, '333333333333333333'), true)
		const command = await repository.getById(id)
		assert.equal(command?.isActive, false)
		assert.equal(command.updatedBy, '333333333333333333')
		assert.equal(await repository.setActive('999999999999', true, '1'), false)
	})

	test('listSummaries liste toutes les commandes, triées, avec leur état', async () => {
		await repository.create(build('b'))
		await repository.create(build('a', { isActive: false }))
		assert.deepEqual(await repository.listSummaries(guildId), [
			{ name: 'a', isActive: false },
			{ name: 'b', isActive: true },
		])
	})

	test('delete supprime la commande et libère ses noms', async () => {
		const id = await repository.create(build('regles', { aliases: ['aide'] }))
		assert.equal(await repository.delete(id), true)
		assert.equal(await repository.delete(id), false)
		assert.equal(await repository.findByTrigger(guildId, 'aide'), null)
		await repository.create(build('aide'))
	})

	test('listActive exclut les commandes désactivées, listByUseCount trie par usage', async () => {
		const first = await repository.create(build('a'))
		const second = await repository.create(build('b'))
		await repository.create(build('c', { isActive: false }))
		await repository.incrementUseCount(second)
		await repository.incrementUseCount(second)
		await repository.incrementUseCount(first)
		assert.deepEqual(
			(await repository.listActive(guildId)).map((command) => command.name),
			['a', 'b'],
		)
		const ranking = await repository.listByUseCount(guildId)
		assert.deepEqual(
			ranking.map((command) => [command.name, command.useCount]),
			[
				['b', 2],
				['a', 1],
			],
		)
	})
})
