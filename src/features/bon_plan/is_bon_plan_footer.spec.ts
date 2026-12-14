import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isBonPlanFooter } from './is_bon_plan_footer.ts'

describe('isBonPlanFooter', () => {
	test('reconnaît les pieds de bon-plan', () => {
		assert.equal(isBonPlanFooter('Bon-plan proposé par quelquun#0'), true)
		assert.equal(isBonPlanFooter('Bon-plan clôturé par quelquun#0'), true)
	})

	test('refuse tout le reste', () => {
		assert.equal(isBonPlanFooter('Autre chose'), false)
		assert.equal(isBonPlanFooter(''), false)
		assert.equal(isBonPlanFooter(null), false)
		assert.equal(isBonPlanFooter(undefined), false)
	})
})
