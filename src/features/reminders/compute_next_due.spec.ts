import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { computeNextDue } from './compute_next_due.ts'

const DUE = new Date('2026-01-01T10:00:00.000Z')
const DAY_SECONDS = 86_400

describe('computeNextDue', () => {
	test('ajoute une période quand le rappel part à l’heure', () => {
		const now = new Date('2026-01-01T10:00:05.000Z')
		assert.equal(
			computeNextDue(DUE, DAY_SECONDS, now).toISOString(),
			'2026-01-02T10:00:00.000Z',
		)
	})

	test('ne dérive pas malgré un envoi tardif', () => {
		const now = new Date('2026-01-01T10:20:00.000Z')
		assert.equal(computeNextDue(DUE, 3600, now).toISOString(), '2026-01-01T11:00:00.000Z')
	})

	test('saute les échéances manquées pendant une panne', () => {
		const now = new Date('2026-01-04T12:00:00.000Z')
		assert.equal(
			computeNextDue(DUE, DAY_SECONDS, now).toISOString(),
			'2026-01-05T10:00:00.000Z',
		)
	})

	test('reste strictement après maintenant pile sur une échéance', () => {
		const now = new Date('2026-01-03T10:00:00.000Z')
		assert.equal(
			computeNextDue(DUE, DAY_SECONDS, now).toISOString(),
			'2026-01-04T10:00:00.000Z',
		)
	})

	test('avance d’une période si l’échéance est dans le futur', () => {
		const now = new Date('2025-12-31T00:00:00.000Z')
		assert.equal(
			computeNextDue(DUE, DAY_SECONDS, now).toISOString(),
			'2026-01-02T10:00:00.000Z',
		)
	})
})
