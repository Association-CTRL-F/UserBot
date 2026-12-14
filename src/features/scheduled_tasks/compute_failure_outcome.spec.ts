import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeFailureOutcome } from './compute_failure_outcome.ts'

const NOW = new Date('2026-01-01T12:00:00.000Z')

describe('computeFailureOutcome', () => {
	test('premier échec : nouvel essai dans 2 minutes', () => {
		assert.deepEqual(computeFailureOutcome(0, NOW), {
			status: 'pending',
			attempts: 1,
			nextAttemptAt: new Date('2026-01-01T12:02:00.000Z'),
		})
	})

	test('le délai double à chaque échec', () => {
		assert.deepEqual(computeFailureOutcome(3, NOW), {
			status: 'pending',
			attempts: 4,
			nextAttemptAt: new Date(NOW.getTime() + 16 * 60_000),
		})
	})

	test('abandonne au cinquième échec', () => {
		assert.deepEqual(computeFailureOutcome(4, NOW), { status: 'failed', attempts: 5 })
	})
})
