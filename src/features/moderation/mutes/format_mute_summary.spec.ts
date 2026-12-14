import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatMuteSummary } from './format_mute_summary.ts'

describe('formatMuteSummary', () => {
	test('liste les réussites avec leurs notes puis les échecs', () => {
		const text = formatMuteSummary('Mutes appliqués', [
			{ label: 'a#0', error: null, note: null },
			{ label: 'b#0', error: null, note: 'MP non envoyé' },
			{ label: 'c', error: 'introuvable', note: null },
		])
		assert.equal(
			text,
			'Mutes appliqués : 2\na#0\nb#0 (MP non envoyé)\n\nÉchecs :\nc : introuvable',
		)
	})

	test('sans échec, pas de section d’échecs', () => {
		assert.equal(formatMuteSummary('Mutes levés', []), 'Mutes levés : 0')
	})
})
