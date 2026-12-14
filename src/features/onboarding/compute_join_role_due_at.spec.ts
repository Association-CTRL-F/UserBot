import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeJoinRoleDueAt } from './compute_join_role_due_at.ts'

const NOW = new Date('2026-01-01T12:00:00Z')

describe('computeJoinRoleDueAt', () => {
	test("ajoute le délai à la date de départ quand l'échéance est future", () => {
		const since = new Date('2026-01-01T11:50:00Z')
		assert.equal(
			computeJoinRoleDueAt(since, 30 * 60_000, NOW).toISOString(),
			'2026-01-01T12:20:00.000Z',
		)
	})

	test('renvoie maintenant quand le délai est dépassé', () => {
		const since = new Date('2026-01-01T08:00:00Z')
		assert.equal(computeJoinRoleDueAt(since, 30 * 60_000, NOW).getTime(), NOW.getTime())
	})
})
