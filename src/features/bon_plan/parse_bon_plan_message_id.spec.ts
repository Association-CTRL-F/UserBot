import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseBonPlanMessageId } from './parse_bon_plan_message_id.ts'

describe('parseBonPlanMessageId', () => {
	test('accepte 17 à 20 chiffres, espaces ignorés', () => {
		assert.equal(parseBonPlanMessageId('12345678901234567'), '12345678901234567')
		assert.equal(parseBonPlanMessageId(' 12345678901234567890 '), '12345678901234567890')
	})

	test('refuse les valeurs trop courtes, trop longues ou non numériques', () => {
		assert.equal(parseBonPlanMessageId('1234567890123456'), null)
		assert.equal(parseBonPlanMessageId('123456789012345678901'), null)
		assert.equal(parseBonPlanMessageId('12345678901234567a'), null)
	})
})
