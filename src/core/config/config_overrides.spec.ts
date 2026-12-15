import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { applyConfigOverrides } from './apply_config_overrides.ts'
import { diffConfigOverrides } from './diff_config_overrides.ts'
import { OVERRIDABLE_CONFIG_KEYS } from './overridable_config_keys.ts'
import { parseGuildConfig } from './parse_guild_config.ts'
import { readConfigValue } from './read_config_value.ts'

const fileConfig = parseGuildConfig({ guild: { GUILD_ID: '123456789012345678' } })

describe('OVERRIDABLE_CONFIG_KEYS', () => {
	test('liste chaque réglage de /setup, jamais GUILD_ID', () => {
		for (const key of [
			'timezone',
			'richPresenceText',
			'guild.COMMANDS_PREFIX',
			'guild.TIMEOUT_JOIN',
			'guild.channels.REPORT_CHANNEL_ID',
			'guild.roles.MUTED_ROLE_ID',
			'guild.managers.THREADS_MANAGER_CHANNELS_IDS',
		]) {
			assert.ok(OVERRIDABLE_CONFIG_KEYS.includes(key), key)
		}
		assert.ok(!OVERRIDABLE_CONFIG_KEYS.includes('guild.GUILD_ID'))
		assert.ok(!OVERRIDABLE_CONFIG_KEYS.includes('guild.channels'))
	})
})

describe('readConfigValue', () => {
	test('lit une clé pointée, undefined si le chemin manque', () => {
		assert.equal(readConfigValue(fileConfig, 'guild.COMMANDS_PREFIX'), '!')
		assert.equal(readConfigValue(fileConfig, 'guild.channels.REPORT_CHANNEL_ID'), null)
		assert.equal(readConfigValue(fileConfig, 'guild.inconnu.X'), undefined)
	})
})

describe('applyConfigOverrides et diffConfigOverrides', () => {
	test('appliquer puis comparer redonne les mêmes valeurs', () => {
		const overrides = new Map<string, unknown>([
			['guild.channels.REPORT_CHANNEL_ID', '223456789012345678'],
			['guild.managers.VOICE_MANAGER_CHANNELS_IDS', ['323456789012345678']],
			['richPresenceText', 'Salut'],
		])
		const next = parseGuildConfig(applyConfigOverrides(fileConfig, overrides))
		assert.equal(next.guild.channels.REPORT_CHANNEL_ID, '223456789012345678')
		assert.equal(next.guild.GUILD_ID, '123456789012345678')
		assert.deepEqual(diffConfigOverrides(fileConfig, next), overrides)
	})

	test("n'altère pas la configuration du fichier", () => {
		const copy = structuredClone(fileConfig)
		applyConfigOverrides(fileConfig, new Map([['guild.COMMANDS_PREFIX', '?']]))
		assert.deepEqual(fileConfig, copy)
	})

	test('aucune différence, aucune valeur en base', () => {
		assert.equal(diffConfigOverrides(fileConfig, fileConfig).size, 0)
	})
})
