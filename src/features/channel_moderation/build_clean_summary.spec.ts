import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCleanSummary } from './build_clean_summary.ts'

describe('buildCleanSummary', () => {
	test('accorde le singulier et le pluriel', () => {
		assert.equal(buildCleanSummary(1, 0), '1 message supprimé 👌')
		assert.equal(buildCleanSummary(5, 0), '5 messages supprimés 👌')
	})

	test('aucun message supprimé', () => {
		assert.equal(buildCleanSummary(0, 0), 'Aucun message supprimé 😕')
	})

	test('signale les messages trop anciens', () => {
		assert.equal(
			buildCleanSummary(3, 1),
			"3 messages supprimés 👌\n1 message datant de plus de 14 jours n'a pas pu être supprimé.",
		)
		assert.match(
			buildCleanSummary(0, 2),
			/2 messages datant de plus de 14 jours n'ont pas pu être supprimés\.$/,
		)
	})
})
