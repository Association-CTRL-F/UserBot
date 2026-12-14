import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeReminderRetry } from './compute_reminder_retry.ts'

const NOW = new Date('2026-01-01T00:00:00.000Z')
const MINUTE_MS = 60_000

describe('computeReminderRetry', () => {
	test('replanifie avec un délai exponentiel', () => {
		for (const [attempts, minutes] of [
			[1, 2],
			[2, 4],
			[3, 8],
			[4, 16],
		] as const) {
			const plan = computeReminderRetry(attempts, NOW)
			assert.equal(plan.status, 'failed')
			assert.equal(plan.nextAttemptAt.getTime(), NOW.getTime() + minutes * MINUTE_MS)
		}
	})

	test('abandonne au cinquième échec', () => {
		assert.deepEqual(computeReminderRetry(5, NOW), { status: 'dead', nextAttemptAt: null })
		assert.deepEqual(computeReminderRetry(9, NOW), { status: 'dead', nextAttemptAt: null })
	})
})
