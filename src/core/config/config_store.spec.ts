import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, test } from 'node:test'
import { createLogger } from '../logger/logger.ts'
import { ConfigStore } from './config_store.ts'
import { InvalidConfigError } from './invalid_config_error.ts'
import type { StoredConfig, StoredConfigSource } from './stored_config.ts'

const logger = createLogger({ level: 'fatal', pretty: false })
const GUILD_ID = '123456789012345678'
const CHANNEL_ID = '223456789012345678'
const ACTOR_ID = '323456789012345678'

function createFileConfig(): Record<string, unknown> {
	return { timezone: 'Europe/Paris', richPresenceText: 'Fichier', guild: { GUILD_ID } }
}

function createStored(config: unknown): StoredConfig {
	return { config, updatedBy: ACTOR_ID, updatedAt: new Date(0) }
}

/** Faux stockage : une configuration au plus, en mémoire, avec la liste des appels. */
function createSource(initial: StoredConfig | null = null) {
	const state: { stored: StoredConfig | null; calls: string[] } = { stored: initial, calls: [] }
	const source: StoredConfigSource = {
		find: (guildId) => {
			assert.equal(guildId, GUILD_ID)
			return Promise.resolve(state.stored)
		},
		save: (_guildId, config, actorId, at) => {
			state.calls.push('save')
			state.stored = { config, updatedBy: actorId, updatedAt: at }
			return Promise.resolve()
		},
		remove: () => {
			state.calls.push('remove')
			state.stored = null
			return Promise.resolve()
		},
	}
	return { source, state }
}

describe('ConfigStore', () => {
	let directory = ''
	let path = ''

	beforeEach(async () => {
		directory = await mkdtemp(join(tmpdir(), 'userbot-config-'))
		path = join(directory, 'config.json')
		await writeFile(path, JSON.stringify(createFileConfig()))
	})

	afterEach(async () => {
		await rm(directory, { recursive: true, force: true })
	})

	test('utilise config.json tant que la base est vide', async () => {
		const store = await ConfigStore.load({ path, source: createSource().source, logger })
		assert.equal(store.current.richPresenceText, 'Fichier')
		assert.deepEqual(store.origin, { kind: 'file' })
	})

	test('refuse un fichier absent avec une InvalidConfigError', async () => {
		const options = { path: join(directory, 'absent.json'), source: createSource().source }
		await assert.rejects(ConfigStore.load({ ...options, logger }), InvalidConfigError)
	})

	test('la configuration en base remplace config.json en entier', async () => {
		const stored = { ...createFileConfig(), richPresenceText: 'Base', timezone: 'UTC' }
		const { source } = createSource(createStored(stored))
		const store = await ConfigStore.load({ path, source, logger })
		assert.equal(store.current.richPresenceText, 'Base')
		assert.equal(store.current.timezone, 'UTC')
		assert.deepEqual(store.origin, {
			kind: 'database',
			updatedBy: ACTOR_ID,
			updatedAt: new Date(0),
			differsFromFile: ['richPresenceText', 'timezone'],
		})
	})

	test('refuse de démarrer si la configuration en base est invalide', async () => {
		const { source } = createSource(createStored({ ...createFileConfig(), timezone: 'Pas/Un' }))
		await assert.rejects(ConfigStore.load({ path, source, logger }), (error: unknown) => {
			assert.ok(error instanceof InvalidConfigError)
			assert.match(error.message, /guild_config/)
			return true
		})
	})

	test("refuse une configuration en base d'un autre GUILD_ID", async () => {
		const stored = { ...createFileConfig(), guild: { GUILD_ID: '999999999999999999' } }
		const { source } = createSource(createStored(stored))
		await assert.rejects(ConfigStore.load({ path, source, logger }), InvalidConfigError)
	})

	test('le premier /setup crée la configuration en base, sans toucher au fichier', async () => {
		const { source, state } = createSource()
		const store = await ConfigStore.load({ path, source, logger })
		const before = await readFile(path, 'utf8')
		const updated = await store.update(
			(current) => ({
				...current,
				guild: {
					...current.guild,
					channels: { ...current.guild.channels, REPORT_CHANNEL_ID: CHANNEL_ID },
				},
			}),
			ACTOR_ID,
		)

		assert.equal(updated.guild.channels.REPORT_CHANNEL_ID, CHANNEL_ID)
		assert.deepEqual(state.stored?.config, updated)
		assert.equal(state.stored.updatedBy, ACTOR_ID)
		assert.equal(store.origin.kind, 'database')
		assert.equal(await readFile(path, 'utf8'), before)
	})

	test("une modification sans effet n'écrit rien en base", async () => {
		const { source, state } = createSource()
		const store = await ConfigStore.load({ path, source, logger })
		await store.update((current) => ({ ...current, richPresenceText: 'Fichier' }), ACTOR_ID)
		assert.deepEqual(state.calls, [])
		assert.equal(store.origin.kind, 'file')
	})

	test('une mise à jour invalide laisse la mémoire et la base inchangées', async () => {
		const { source, state } = createSource()
		const store = await ConfigStore.load({ path, source, logger })
		await assert.rejects(
			store.update((current) => ({ ...current, timezone: 'Pas/UnFuseau' }), null),
			InvalidConfigError,
		)
		assert.equal(store.current.timezone, 'Europe/Paris')
		assert.deepEqual(state.calls, [])
	})

	test('refuse de modifier GUILD_ID, qui reste dans le fichier', async () => {
		const { source, state } = createSource()
		const store = await ConfigStore.load({ path, source, logger })
		await assert.rejects(
			store.update(
				(current) => ({
					...current,
					guild: { ...current.guild, GUILD_ID: '999999999999999999' },
				}),
				null,
			),
		)
		assert.equal(store.current.guild.GUILD_ID, GUILD_ID)
		assert.deepEqual(state.calls, [])
	})

	test('reset supprime la configuration en base et revient à config.json', async () => {
		const stored = { ...createFileConfig(), richPresenceText: 'Base' }
		const { source, state } = createSource(createStored(stored))
		const store = await ConfigStore.load({ path, source, logger })
		const after = await store.reset(ACTOR_ID)
		assert.equal(after.richPresenceText, 'Fichier')
		assert.equal(state.stored, null)
		assert.deepEqual(store.origin, { kind: 'file' })
	})
})
