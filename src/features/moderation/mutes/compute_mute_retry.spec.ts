import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeMuteRetry } from './compute_mute_retry.ts'

const now = new Date('2026-01-01T00:00:00.000Z')

describe('computeMuteRetry', () => {
	test('double le délai à chaque échec', () => {
		assert.equal(
			computeMuteRetry(1, now).nextAttemptAt?.toISOString(),
			'2026-01-01T00:02:00.000Z',
		)
		assert.equal(
			computeMuteRetry(3, now).nextAttemptAt?.toISOString(),
			'2026-01-01T00:08:00.000Z',
		)
	})

	test('abandonne au cinquième échec', () => {
		assert.deepEqual(computeMuteRetry(5, now), { status: 'failed', nextAttemptAt: null })
		assert.equal(computeMuteRetry(4, now).status, 'active')
	})
})
