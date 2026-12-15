import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { configLeafKeys } from './config_leaf_keys.ts'
import { diffConfigKeys } from './diff_config_keys.ts'
import { parseGuildConfig } from './parse_guild_config.ts'
import { readConfigValue } from './read_config_value.ts'

const base = parseGuildConfig({ guild: { GUILD_ID: '123456789012345678' } })

describe('configLeafKeys et readConfigValue', () => {
	test('listent et lisent les valeurs par clé pointée', () => {
		const keys = configLeafKeys(base)
		assert.ok(keys.includes('guild.GUILD_ID'))
		assert.ok(keys.includes('guild.channels.REPORT_CHANNEL_ID'))
		assert.ok(keys.includes('guild.managers.VOICE_MANAGER_CHANNELS_IDS'))
		assert.ok(!keys.includes('guild.channels'))
		assert.equal(readConfigValue(base, 'guild.COMMANDS_PREFIX'), '!')
		assert.equal(readConfigValue(base, 'guild.inconnu.X'), undefined)
	})
})

describe('diffConfigKeys', () => {
	test('donne les clés modifiées, listes comprises, triées', () => {
		const changed = parseGuildConfig({
			...base,
			timezone: 'UTC',
			guild: {
				...base.guild,
				managers: {
					...base.guild.managers,
					VOICE_MANAGER_CHANNELS_IDS: ['223456789012345678'],
				},
			},
		})
		assert.deepEqual(diffConfigKeys(base, changed), [
			'guild.managers.VOICE_MANAGER_CHANNELS_IDS',
			'timezone',
		])
	})

	test('aucune différence entre deux configurations égales', () => {
		assert.deepEqual(diffConfigKeys(base, structuredClone(base)), [])
	})
})
