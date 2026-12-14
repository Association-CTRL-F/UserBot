import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildClosedBonPlanTitle } from './build_closed_bon_plan_title.ts'

describe('buildClosedBonPlanTitle', () => {
	test('ajoute le préfixe', () => {
		assert.equal(buildClosedBonPlanTitle('SSD 1 To'), '[TERMINÉ] SSD 1 To')
	})

	test('ne double pas le préfixe', () => {
		assert.equal(buildClosedBonPlanTitle('[TERMINÉ] SSD 1 To'), '[TERMINÉ] SSD 1 To')
	})

	test('utilise un titre par défaut', () => {
		assert.equal(buildClosedBonPlanTitle(null), '[TERMINÉ] Bon-plan')
	})
})
