import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatAlertField } from './format_alert_field.ts'

describe('formatAlertField', () => {
	test('enveloppe le texte dans un bloc de code', () => {
		assert.equal(formatAlertField('salut', 200), '```\nsalut```')
	})

	test('tronque au-delà de la limite et pas avant', () => {
		assert.equal(formatAlertField('abcde', 5), '```\nabcde```')
		assert.equal(formatAlertField('abcdef', 5), '```\nabcde [...]```')
	})

	test('échappe les blocs de code du texte', () => {
		assert.equal(formatAlertField('a```b', 200), '```\na\\`\\`\\`b```')
	})
})
