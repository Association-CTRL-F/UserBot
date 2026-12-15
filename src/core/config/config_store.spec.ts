import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, test } from 'node:test'
import { createLogger } from '../logger/logger.ts'
import type {
	ConfigOverride,
	ConfigOverrideChanges,
	ConfigOverrideSource,
} from './config_override.ts'
import { ConfigStore } from './config_store.ts'
import { InvalidConfigError } from './invalid_config_error.ts'

const logger = createLogger({ level: 'fatal', pretty: false })
const GUILD_ID = '123456789012345678'
const CHANNEL_ID = '223456789012345678'
const REPORT_KEY = 'guild.channels.REPORT_CHANNEL_ID'

function createRawConfig(): string {
	return JSON.stringify({
		timezone: 'Europe/Paris',
		richPresenceText: 'Fichier',
		guild: { GUILD_ID },
	})
}

function createOverride(key: string, value: unknown): ConfigOverride {
	return { key, value, updatedBy: '323456789012345678', updatedAt: new Date(0) }
}

/** Faux stockage : garde les lignes en mémoire et note chaque enregistrement. */
function createSource(initial: readonly ConfigOverride[] = []) {
	const rows = new Map(initial.map((row) => [row.key, row]))
	const saves: ConfigOverrideChanges[] = []
	const source: ConfigOverrideSource = {
		list: (guildId) => {
			assert.equal(guildId, GUILD_ID)
			return Promise.resolve([...rows.values()])
		},
		save: (_guildId, changes, actorId, at) => {
			saves.push(changes)
			for (const key of changes.deletes) {
				rows.delete(key)
			}
			for (const [key, value] of changes.upserts) {
				rows.set(key, { key, value, updatedBy: actorId, updatedAt: at })
			}
			return Promise.resolve()
		},
	}
	return { source, rows, saves }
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

	test('charge config.json seul quand la base est vide', async () => {
		const store = await ConfigStore.load({ path, source: createSource().source, logger })
		assert.equal(store.current.guild.GUILD_ID, GUILD_ID)
		assert.equal(store.current.richPresenceText, 'Fichier')
		assert.deepEqual(store.overrides, [])
	})

	test('refuse un fichier absent avec une InvalidConfigError', async () => {
		const options = { path: join(directory, 'absent.json'), source: createSource().source }
		await assert.rejects(ConfigStore.load({ ...options, logger }), InvalidConfigError)
	})

	test('les valeurs en base passent devant celles du fichier', async () => {
		const { source } = createSource([
			createOverride(REPORT_KEY, CHANNEL_ID),
			createOverride('richPresenceText', 'Base'),
		])
		const store = await ConfigStore.load({ path, source, logger })
		assert.equal(store.current.guild.channels.REPORT_CHANNEL_ID, CHANNEL_ID)
		assert.equal(store.current.richPresenceText, 'Base')
		assert.deepEqual(
			store.overrides.map((override) => [override.key, override.fileValue]),
			[
				['guild.channels.REPORT_CHANNEL_ID', null],
				['richPresenceText', 'Fichier'],
			],
		)
	})

	test('ignore une clé en base inconnue de cette version', async () => {
		const { source } = createSource([createOverride('guild.channels.ANCIEN', CHANNEL_ID)])
		const store = await ConfigStore.load({ path, source, logger })
		assert.deepEqual(store.overrides, [])
	})

	test('refuse de démarrer si une valeur en base est invalide, en la nommant', async () => {
		const { source } = createSource([createOverride(REPORT_KEY, 'pas-un-id')])
		await assert.rejects(ConfigStore.load({ path, source, logger }), (error: unknown) => {
			assert.ok(error instanceof InvalidConfigError)
			assert.match(error.message, /guild\.channels\.REPORT_CHANNEL_ID/)
			return true
		})
	})

	test('enregistre en base la seule différence, sans toucher au fichier', async () => {
		const { source, saves, rows } = createSource()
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
			'423456789012345678',
		)

		assert.equal(updated.guild.channels.REPORT_CHANNEL_ID, CHANNEL_ID)
		assert.deepEqual([...(saves[0]?.upserts ?? [])], [[REPORT_KEY, CHANNEL_ID]])
		assert.equal(rows.get(REPORT_KEY)?.updatedBy, '423456789012345678')
		assert.equal(await readFile(path, 'utf8'), before)
	})

	test('revenir à la valeur du fichier supprime la valeur en base', async () => {
		const { source, rows } = createSource([createOverride('richPresenceText', 'Base')])
		const store = await ConfigStore.load({ path, source, logger })
		await store.update((current) => ({ ...current, richPresenceText: 'Fichier' }), null)
		assert.equal(rows.size, 0)
		assert.deepEqual(store.overrides, [])
	})

	test("une valeur inchangée n'écrit rien en base", async () => {
		const { source, saves } = createSource([createOverride('richPresenceText', 'Base')])
		const store = await ConfigStore.load({ path, source, logger })
		await store.update((current) => ({ ...current, richPresenceText: 'Base' }), null)
		assert.equal(saves.length, 0)
	})

	test('une mise à jour invalide laisse la mémoire et la base inchangées', async () => {
		const { source, saves } = createSource()
		const store = await ConfigStore.load({ path, source, logger })
		await assert.rejects(
			store.update((current) => ({ ...current, timezone: 'Pas/UnFuseau' }), null),
			InvalidConfigError,
		)
		assert.equal(store.current.timezone, 'Europe/Paris')
		assert.equal(saves.length, 0)
	})

	test('refuse de modifier GUILD_ID, qui reste dans le fichier', async () => {
		const { source, saves } = createSource()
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
		assert.equal(saves.length, 0)
	})

	test('reset remet la valeur du fichier et supprime la ligne en base', async () => {
		const { source, rows } = createSource([
			createOverride(REPORT_KEY, CHANNEL_ID),
			createOverride('richPresenceText', 'Base'),
		])
		const store = await ConfigStore.load({ path, source, logger })
		const after = await store.reset(['richPresenceText'], null)
		assert.equal(after.richPresenceText, 'Fichier')
		assert.equal(after.guild.channels.REPORT_CHANNEL_ID, CHANNEL_ID)
		assert.deepEqual([...rows.keys()], [REPORT_KEY])
	})
})
