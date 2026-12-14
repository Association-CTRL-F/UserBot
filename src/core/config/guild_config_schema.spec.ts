import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { describe, test } from 'node:test'
import { guildConfigSchema } from './guild_config_schema.ts'

const VALID_ID = '123456789012345678'
const OTHER_ID = '223456789012345678'

async function readExampleConfig(): Promise<unknown> {
	const url = new URL('../../../config/env/config.example.json', import.meta.url)
	return JSON.parse(await readFile(url, 'utf8'))
}

function minimalConfig(guildOverrides: Readonly<Record<string, unknown>> = {}): unknown {
	return { guild: { GUILD_ID: VALID_ID, ...guildOverrides } }
}

describe('guildConfigSchema', () => {
	test("charge le fichier d'exemple sans modification", async () => {
		const config = guildConfigSchema.parse(await readExampleConfig())
		assert.equal(config.guild.GUILD_ID, VALID_ID)
		assert.equal(config.guild.channels.REPORT_CHANNEL_ID, null)
		assert.deepEqual(config.guild.managers.VOICE_MANAGER_CHANNELS_IDS, [])
	})

	test('complète les clés manquantes avec les valeurs par défaut', () => {
		const config = guildConfigSchema.parse(minimalConfig())
		assert.equal(config.timezone, 'Europe/Paris')
		assert.equal(config.richPresenceText, '')
		assert.equal(config.guild.TIMEOUT_JOIN, '30m')
		assert.equal(config.guild.COMMANDS_PREFIX, '!')
		assert.equal(config.guild.roles.MODO_ROLE_ID, null)
	})

	test('transforme une chaîne vide en null pour les identifiants facultatifs', () => {
		const config = guildConfigSchema.parse(minimalConfig({ roles: { MODO_ROLE_ID: '' } }))
		assert.equal(config.guild.roles.MODO_ROLE_ID, null)
	})

	test('normalise les managers CSV et tableau en liste dédoublonnée', () => {
		const config = guildConfigSchema.parse(
			minimalConfig({
				managers: {
					VOICE_MANAGER_CHANNELS_IDS: `${VALID_ID}, ${OTHER_ID},${VALID_ID}`,
					NOLOGS_MANAGER_CHANNELS_IDS: [OTHER_ID, OTHER_ID],
				},
			}),
		)
		assert.deepEqual(config.guild.managers.VOICE_MANAGER_CHANNELS_IDS, [VALID_ID, OTHER_ID])
		assert.deepEqual(config.guild.managers.NOLOGS_MANAGER_CHANNELS_IDS, [OTHER_ID])
	})

	test('refuse un identifiant Discord invalide', () => {
		const result = guildConfigSchema.safeParse(
			minimalConfig({ channels: { REPORT_CHANNEL_ID: 'abc' } }),
		)
		assert.equal(result.success, false)
	})

	test('refuse un identifiant invalide dans une liste de managers', () => {
		const result = guildConfigSchema.safeParse(
			minimalConfig({ managers: { VOICE_MANAGER_CHANNELS_IDS: `${VALID_ID},nope` } }),
		)
		assert.equal(result.success, false)
	})

	test('refuse une configuration sans GUILD_ID', () => {
		assert.equal(guildConfigSchema.safeParse({ guild: {} }).success, false)
	})

	test('refuse un fuseau horaire invalide', () => {
		const result = guildConfigSchema.safeParse({
			...(minimalConfig() as Record<string, unknown>),
			timezone: 'Mars/Olympus',
		})
		assert.equal(result.success, false)
	})

	test('refuse un préfixe de commande trop long ou vide', () => {
		assert.equal(
			guildConfigSchema.safeParse(minimalConfig({ COMMANDS_PREFIX: '' })).success,
			false,
		)
		assert.equal(
			guildConfigSchema.safeParse(minimalConfig({ COMMANDS_PREFIX: '123456' })).success,
			false,
		)
	})

	test('refuse un TIMEOUT_JOIN illisible ou inférieur à une minute', () => {
		for (const value of ['bientôt', '', '30s', '0', '-5m']) {
			assert.equal(
				guildConfigSchema.safeParse(minimalConfig({ TIMEOUT_JOIN: value })).success,
				false,
				value,
			)
		}
	})

	test('accepte un TIMEOUT_JOIN valide en conservant la chaîne', () => {
		const config = guildConfigSchema.parse(minimalConfig({ TIMEOUT_JOIN: '1h30m' }))
		assert.equal(config.guild.TIMEOUT_JOIN, '1h30m')
	})
})
