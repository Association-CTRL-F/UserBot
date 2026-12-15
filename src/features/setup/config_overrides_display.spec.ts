import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { ConfigOverrideView } from '../../core/config/config_store.ts'
import { buildOverrideChoices } from './build_override_choices.ts'
import { describeConfigOverrides } from './describe_config_overrides.ts'
import { RESET_ALL_KEYS } from './reset_all_keys.ts'

function createView(key: string, value: unknown, fileValue: unknown): ConfigOverrideView {
	return { key, value, fileValue, updatedBy: '123456789012345678', updatedAt: new Date(0) }
}

const views = [
	createView('guild.channels.REPORT_CHANNEL_ID', '223456789012345678', null),
	createView('richPresenceText', 'Base', 'Fichier'),
]

describe('describeConfigOverrides', () => {
	test('annonce une configuration venant entièrement du fichier', () => {
		assert.match(describeConfigOverrides([]), /toute la configuration vient de config\.json/)
	})

	test('donne pour chaque clé la valeur en base, celle du fichier et son auteur', () => {
		const text = describeConfigOverrides(views)
		assert.match(text, /^2 valeur\(s\) en base/)
		assert.match(
			text,
			/`guild\.channels\.REPORT_CHANNEL_ID` : `"223456789012345678"` \(config\.json : `null`\) par <@123456789012345678>, <t:0:R>/,
		)
	})
})

describe('buildOverrideChoices', () => {
	test('propose « tout » puis les clés en base', () => {
		assert.deepEqual(
			buildOverrideChoices(views, '').map((choice) => choice.value),
			[RESET_ALL_KEYS, 'guild.channels.REPORT_CHANNEL_ID', 'richPresenceText'],
		)
	})

	test('filtre les clés sur la saisie, sans casse', () => {
		assert.deepEqual(
			buildOverrideChoices(views, 'REPORT').map((choice) => choice.value),
			[RESET_ALL_KEYS, 'guild.channels.REPORT_CHANNEL_ID'],
		)
	})

	test('ne propose rien quand la base est vide', () => {
		assert.deepEqual(buildOverrideChoices([], ''), [])
	})
})
