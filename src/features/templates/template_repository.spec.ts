import assert from 'node:assert/strict'
import { after, afterEach, before, describe, test } from 'node:test'
import { Kysely, MysqlDialect, CompiledQuery } from 'kysely'
import { createPool } from 'mysql2'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import { TemplateRepository } from './template_repository.ts'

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

/** Fabrique un identifiant de serveur unique pour isoler chaque test. */
function buildGuildId(): string {
	return `9${Date.now()}${Math.floor(Math.random() * 1000)}`
}

function buildUpsertInput(guildId: string, overrides: { key?: string; content?: string } = {}) {
	return {
		guildId,
		key: overrides.key ?? 'ban_scam',
		content: overrides.content ?? 'Contenu personnalisé',
		updatedBy: '111111111111111111',
	}
}

describe('TemplateRepository (base réelle)', { skip: databaseUrl === undefined }, () => {
	const guildIds: string[] = []
	let db: Kysely<UserbotDatabase>
	let repository: TemplateRepository

	function newGuildId(): string {
		const guildId = buildGuildId()
		guildIds.push(guildId)
		return guildId
	}

	before(() => {
		assert.ok(databaseUrl !== undefined)
		db = connect(databaseUrl)
		repository = new TemplateRepository(db)
	})

	afterEach(async () => {
		await db.deleteFrom('message_templates').where('guild_id', 'in', guildIds).execute()
	})

	after(async () => {
		await db.destroy()
	})

	test('get retombe sur le modèle global quand le serveur n’a pas de surcharge', async () => {
		const template = await repository.get(newGuildId(), 'ban_scam')
		assert.ok(template !== null)
		assert.equal(template.isGlobalDefault, true)
		assert.ok(template.content.startsWith('**Vous êtes à présent banni'))
	})

	test('get renvoie null pour une clé inconnue', async () => {
		assert.equal(await repository.get(newGuildId(), 'inconnue'), null)
	})

	test('upsert crée puis remplace la surcharge du serveur', async () => {
		const guildId = newGuildId()
		await repository.upsert(buildUpsertInput(guildId))
		await repository.upsert(buildUpsertInput(guildId, { content: 'Nouveau contenu' }))
		const template = await repository.get(guildId, 'ban_scam')
		assert.ok(template !== null)
		assert.equal(template.content, 'Nouveau contenu')
		assert.equal(template.isGlobalDefault, false)
		assert.ok(template.updatedAt instanceof Date)
	})

	test('list fusionne les surcharges avec les modèles globaux, triés par clé', async () => {
		const guildId = newGuildId()
		await repository.upsert(buildUpsertInput(guildId, { key: 'ban', content: 'Ban perso' }))
		await repository.upsert(buildUpsertInput(guildId))
		const templates = await repository.list(guildId)
		const keys = templates.map((template) => template.key)
		assert.deepEqual(
			keys,
			[...keys].sort((left, right) => left.localeCompare(right)),
		)
		assert.equal(new Set(keys).size, keys.length)
		assert.equal(templates.find((template) => template.key === 'ban')?.isGlobalDefault, false)
		assert.equal(
			templates.find((template) => template.key === 'ban_scam')?.content,
			'Contenu personnalisé',
		)
		const untouched = await repository.list(newGuildId())
		assert.equal(
			untouched.find((template) => template.key === 'ban_scam')?.isGlobalDefault,
			true,
		)
	})

	test('delete supprime uniquement la surcharge du serveur', async () => {
		const guildId = newGuildId()
		await repository.upsert(buildUpsertInput(guildId))
		assert.equal(await repository.delete(guildId, 'ban_scam'), true)
		assert.equal(await repository.delete(guildId, 'ban_scam'), false)
		assert.equal((await repository.get(guildId, 'ban_scam'))?.isGlobalDefault, true)
	})

	test('delete ne touche jamais aux modèles globaux', async () => {
		assert.equal(await repository.delete('0', 'ban_scam'), false)
		assert.notEqual(await repository.get(newGuildId(), 'ban_scam'), null)
	})
})
