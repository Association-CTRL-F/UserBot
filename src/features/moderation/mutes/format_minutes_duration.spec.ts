import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatMinutesDuration } from './format_minutes_duration.ts'

describe('formatMinutesDuration', () => {
	test('découpe en jours, heures et minutes', () => {
		assert.equal(formatMinutesDuration(1 + 120 + 1440 * 2), '2 jours 2 heures 1 minute')
	})

	test('omet les unités nulles', () => {
		assert.equal(formatMinutesDuration(60), '1 heure')
		assert.equal(formatMinutesDuration(0), '0 minute')
	})
})
