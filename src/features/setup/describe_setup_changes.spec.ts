import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { guildConfigSchema } from '../../core/config/guild_config_schema.ts'
import { describeBotChange } from './describe_bot_change.ts'
import { describeIdChange } from './describe_id_change.ts'
import { describeListChange } from './describe_list_change.ts'
import { resolveSettingChoice } from './resolve_setting_choice.ts'
import { ROLE_SETTING_CHOICES } from './role_setting_choices.ts'
import { UnknownSettingError } from './unknown_setting_error.ts'

const before = guildConfigSchema.parse({
	richPresenceText: '',
	guild: { GUILD_ID: '123456789012345678' },
})

describe('describeBotChange', () => {
	test('liste uniquement les valeurs modifiées', () => {
		const after = guildConfigSchema.parse({
			...before,
			richPresenceText: 'bonjour',
			guild: { ...before.guild, COMMANDS_PREFIX: '?' },
		})
		assert.deepEqual(describeBotChange(before, after), [
			'Présence : *aucune* → `bonjour`',
			'Préfixe : `!` → `?`',
		])
	})

	test('ne renvoie rien sans changement', () => {
		assert.deepEqual(describeBotChange(before, before), [])
	})
})

describe('describeIdChange', () => {
	test('affiche un salon ancien et nouveau', () => {
		assert.equal(
			describeIdChange('channel', 'Blabla', null, '123456789012345678'),
			'Blabla : *aucun* → <#123456789012345678>',
		)
	})

	test('affiche un rôle', () => {
		assert.equal(describeIdChange('role', 'Muted', '1', '2'), 'Muted : <@&1> → <@&2>')
	})
})

describe('describeListChange', () => {
	test('affiche les listes de salons', () => {
		assert.equal(
			describeListChange('Sans logs', [], ['1', '2']),
			'Sans logs : *aucun* → <#1> <#2>',
		)
	})
})

describe('resolveSettingChoice', () => {
	test('retrouve le paramètre', () => {
		assert.equal(resolveSettingChoice(ROLE_SETTING_CHOICES, 'MODO_ROLE_ID').name, 'Modérateurs')
	})

	test('refuse une clé inconnue', () => {
		assert.throws(
			() => resolveSettingChoice(ROLE_SETTING_CHOICES, 'AUTRE'),
			UnknownSettingError,
		)
	})
})
