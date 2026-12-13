import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, test } from 'node:test'
import { createLogger } from '../logger/logger.ts'
import { ConfigStore } from './config_store.ts'
import { InvalidConfigError } from './invalid_config_error.ts'

const logger = createLogger({ level: 'fatal', pretty: false })

function createRawConfig(guildId = '123456789012345678'): string {
	return JSON.stringify({ timezone: 'Europe/Paris', guild: { GUILD_ID: guildId } })
}

describe('ConfigStore', () => {
	let directory = ''
	let path = ''

	beforeEach(async () => {
		directory = await mkdtemp(join(tmpdir(), 'userbot-config-'))
		path = join(directory, 'config.json')
		await writeFile(path, createRawConfig())
	})

	afterEach(async () => {
		await rm(directory, { recursive: true, force: true })
	})

	test('charge la configuration du fichier', async () => {
		const store = await ConfigStore.load(path, logger)
		assert.equal(store.current.guild.GUILD_ID, '123456789012345678')
	})

	test('refuse un fichier absent avec une InvalidConfigError', async () => {
		await assert.rejects(
			ConfigStore.load(join(directory, 'absent.json'), logger),
			InvalidConfigError,
		)
	})

	test("valide d'abord, puis écrit le fichier, puis remplace la valeur en mémoire", async () => {
		const store = await ConfigStore.load(path, logger)
		const updated = await store.update((current) => ({ ...current, richPresenceText: 'Salut' }))

		assert.equal(updated.richPresenceText, 'Salut')
		assert.equal(store.current.richPresenceText, 'Salut')
		const written: unknown = JSON.parse(await readFile(path, 'utf8'))
		assert.deepEqual(written, JSON.parse(JSON.stringify(store.current)))
	})

	test('une mise à jour invalide laisse la mémoire et le fichier inchangés', async () => {
		const store = await ConfigStore.load(path, logger)
		const before = await readFile(path, 'utf8')

		await assert.rejects(
			store.update((current) => ({
				...current,
				guild: { ...current.guild, GUILD_ID: 'invalide' },
			})),
			InvalidConfigError,
		)

		assert.equal(store.current.guild.GUILD_ID, '123456789012345678')
		assert.equal(await readFile(path, 'utf8'), before)
	})

	test('crée le dossier manquant lors de la première écriture', async () => {
		const store = await ConfigStore.load(path, logger)
		await rm(directory, { recursive: true, force: true })
		await store.update((current) => current)
		assert.equal((await readFile(path, 'utf8')).includes('GUILD_ID'), true)
	})
})
