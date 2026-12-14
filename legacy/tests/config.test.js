import test from 'node:test'
import assert from 'node:assert/strict'
import { validateConfig } from '../src/core/config.js'

const valid = {
	timezone: 'Europe/Paris',
	richPresenceText: 'En ligne',
	guild: {
		GUILD_ID: '123456789012345678',
		TIMEOUT_JOIN: '30m',
		COMMANDS_PREFIX: '!',
		channels: { BP_CHANNEL_ID: '223456789012345678' },
		roles: {},
		managers: { VOICE_MANAGER_CHANNELS_IDS: ['323456789012345678', '423456789012345678'] },
	},
}

test('validateConfig complète et normalise la configuration', () => {
	const config = validateConfig(valid)
	assert.equal(config.guild.channels.BP_CHANNEL_ID, '223456789012345678')
	assert.equal(
		config.guild.managers.VOICE_MANAGER_CHANNELS_IDS,
		'323456789012345678,423456789012345678',
	)
})

test('validateConfig refuse un identifiant invalide', () => {
	assert.throws(
		() => validateConfig({ ...valid, guild: { ...valid.guild, GUILD_ID: 'abc' } }),
		/GUILD_ID/,
	)
})
