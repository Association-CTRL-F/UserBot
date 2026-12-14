import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { guildConfigSchema } from '../../core/config/guild_config_schema.ts'
import { applyBotSetting } from './apply_bot_setting.ts'
import { applyChannelSetting } from './apply_channel_setting.ts'
import { applyManagerSetting } from './apply_manager_setting.ts'
import { applyRoleSetting } from './apply_role_setting.ts'

const ID_A = '123456789012345678'
const ID_B = '223456789012345678'
const ID_C = '323456789012345678'

const base = guildConfigSchema.parse({
	richPresenceText: 'ancienne',
	guild: { GUILD_ID: ID_A, COMMANDS_PREFIX: '!', channels: { BP_CHANNEL_ID: ID_B } },
})

const noBotInput = { presence: null, prefix: null, timeoutJoin: null, timezone: null }

describe('applyBotSetting', () => {
	test('ne change rien sans valeur fournie', () => {
		assert.deepEqual(guildConfigSchema.parse(applyBotSetting(base, noBotInput)), base)
	})

	test('remplace uniquement les valeurs fournies', () => {
		const next = guildConfigSchema.parse(
			applyBotSetting(base, {
				...noBotInput,
				prefix: '?',
				timeoutJoin: '2h',
				timezone: 'America/Montreal',
			}),
		)
		assert.equal(next.guild.COMMANDS_PREFIX, '?')
		assert.equal(next.guild.TIMEOUT_JOIN, '2h')
		assert.equal(next.timezone, 'America/Montreal')
		assert.equal(next.richPresenceText, 'ancienne')
		assert.equal(next.guild.channels.BP_CHANNEL_ID, ID_B)
	})

	test('« off » efface la présence, quelle que soit la casse', () => {
		const next = guildConfigSchema.parse(
			applyBotSetting(base, { ...noBotInput, presence: ' OFF ' }),
		)
		assert.equal(next.richPresenceText, '')
	})

	test("un texte de présence remplace l'ancien", () => {
		const next = guildConfigSchema.parse(
			applyBotSetting(base, { ...noBotInput, presence: 'aide les membres' }),
		)
		assert.equal(next.richPresenceText, 'aide les membres')
	})

	test('produit un candidat que le schéma refuse si une valeur est invalide', () => {
		for (const invalid of [
			{ prefix: '123456' },
			{ prefix: '' },
			{ timeoutJoin: '10s' },
			{ timeoutJoin: 'abc' },
			{ timezone: 'Mars/Olympus' },
		]) {
			const candidate = applyBotSetting(base, { ...noBotInput, ...invalid })
			assert.equal(guildConfigSchema.safeParse(candidate).success, false)
		}
	})
})

describe('applyChannelSetting', () => {
	test('remplace le salon visé sans toucher aux autres', () => {
		const next = guildConfigSchema.parse(applyChannelSetting(base, 'REPORT_CHANNEL_ID', ID_C))
		assert.equal(next.guild.channels.REPORT_CHANNEL_ID, ID_C)
		assert.equal(next.guild.channels.BP_CHANNEL_ID, ID_B)
	})
})

describe('applyRoleSetting', () => {
	test('remplace le rôle visé', () => {
		const next = guildConfigSchema.parse(applyRoleSetting(base, 'MODO_ROLE_ID', ID_C))
		assert.equal(next.guild.roles.MODO_ROLE_ID, ID_C)
		assert.equal(next.guild.roles.MEMBER_ROLE_ID, null)
	})
})

describe('applyManagerSetting', () => {
	test('lit une liste séparée par des virgules', () => {
		const next = guildConfigSchema.parse(
			applyManagerSetting(base, 'VOICE_MANAGER_CHANNELS_IDS', `${ID_B}, ${ID_C}`),
		)
		assert.deepEqual(next.guild.managers.VOICE_MANAGER_CHANNELS_IDS, [ID_B, ID_C])
	})

	test('« off » vide la liste', () => {
		const filled = guildConfigSchema.parse(
			applyManagerSetting(base, 'NOLOGS_MANAGER_CHANNELS_IDS', ID_B),
		)
		const next = guildConfigSchema.parse(
			applyManagerSetting(filled, 'NOLOGS_MANAGER_CHANNELS_IDS', 'Off'),
		)
		assert.deepEqual(next.guild.managers.NOLOGS_MANAGER_CHANNELS_IDS, [])
	})

	test('produit un candidat refusé par le schéma si un identifiant est invalide', () => {
		const candidate = applyManagerSetting(base, 'NOTEXT_MANAGER_CHANNELS_IDS', 'abc')
		assert.equal(guildConfigSchema.safeParse(candidate).success, false)
	})
})
