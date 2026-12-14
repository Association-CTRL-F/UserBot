import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatSecondsDuration } from './format_seconds_duration.ts'

describe('formatSecondsDuration', () => {
	test('secondes seules', () => {
		assert.equal(formatSecondsDuration(1), '1 seconde')
		assert.equal(formatSecondsDuration(45), '45 secondes')
	})

	test('combine les unités et accorde au pluriel', () => {
		assert.equal(formatSecondsDuration(5400), '1 heure 30 minutes')
		assert.equal(formatSecondsDuration(90_061), '1 jour 1 heure 1 minute 1 seconde')
		assert.equal(formatSecondsDuration(2 * 86_400), '2 jours')
	})

	test('valeur négative ou nulle', () => {
		assert.equal(formatSecondsDuration(0), '')
		assert.equal(formatSecondsDuration(-5), '')
	})
})
