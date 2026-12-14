import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatWarningField } from './format_warning_field.ts'
import type { Warning } from './warning_repository.ts'

function buildWarning(overrides: Partial<Warning> = {}): Warning {
	return {
		id: 12,
		discordId: '1',
		executorId: '2',
		executorUsername: 'modo',
		reason: 'Spam',
		preuve: null,
		timestamp: 1_700_000_000,
		...overrides,
	}
}

describe('formatWarningField', () => {
	test('affiche auteur, date et raison', () => {
		assert.deepEqual(formatWarningField(buildWarning()), {
			name: 'Avertissement #12',
			value: 'Par modo - <t:1700000000>\nRaison : Spam',
		})
	})

	test('ajoute la preuve et retombe sur l’identifiant ou « Inconnu »', () => {
		const withProof = formatWarningField(
			buildWarning({ executorUsername: null, preuve: 'https://exemple.fr/a.png' }),
		)
		assert.match(withProof.value, /^Par 2 /)
		assert.match(withProof.value, /Preuve : <https:\/\/exemple\.fr\/a\.png>$/)
		const anonymous = formatWarningField(
			buildWarning({ executorUsername: null, executorId: null, timestamp: null }),
		)
		assert.equal(anonymous.value, 'Par Inconnu\nRaison : Spam')
	})
})
