import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildNoMicChannelName } from './build_no_mic_channel_name.ts'

describe('buildNoMicChannelName', () => {
	test('préfixe le nom du vocal', () => {
		assert.equal(buildNoMicChannelName('Vocal de Léa'), 'No-mic Vocal de Léa')
	})

	test('ne dépasse jamais 100 caractères', () => {
		assert.equal(buildNoMicChannelName('a'.repeat(100)).length, 100)
	})
})
