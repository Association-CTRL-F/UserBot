import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { decideDeleteAttribution } from './decide_delete_attribution.ts'

const NOW = 1_000_000

describe('decideDeleteAttribution', () => {
	test('attribue une entrée récente jamais vue', () => {
		const result = decideDeleteAttribution({
			createdTimestamp: NOW - 2_000,
			count: 1,
			now: NOW,
			attributedCount: undefined,
		})
		assert.deepEqual(result, { matched: true, attributedCount: 1 })
	})

	test("n'attribue pas une entrée ancienne jamais vue mais en retient le compteur", () => {
		const result = decideDeleteAttribution({
			createdTimestamp: NOW - 60_000,
			count: 4,
			now: NOW,
			attributedCount: undefined,
		})
		assert.deepEqual(result, { matched: false, attributedCount: 4 })
	})

	test('attribue une entrée ancienne dont le compteur a augmenté (suppressions agrégées)', () => {
		const result = decideDeleteAttribution({
			createdTimestamp: NOW - 60_000,
			count: 5,
			now: NOW,
			attributedCount: 4,
		})
		assert.deepEqual(result, { matched: true, attributedCount: 5 })
	})

	test("n'attribue pas une entrée déjà consommée", () => {
		const result = decideDeleteAttribution({
			createdTimestamp: NOW - 2_000,
			count: 1,
			now: NOW,
			attributedCount: 1,
		})
		assert.deepEqual(result, { matched: false, attributedCount: 1 })
	})

	test('attribue deux suppressions rapides regroupées dans une même entrée récente', () => {
		const first = decideDeleteAttribution({
			createdTimestamp: NOW - 1_000,
			count: 2,
			now: NOW,
			attributedCount: undefined,
		})
		const second = decideDeleteAttribution({
			createdTimestamp: NOW - 1_000,
			count: 2,
			now: NOW,
			attributedCount: first.attributedCount,
		})
		assert.equal(first.matched, true)
		assert.equal(second.matched, true)
		assert.equal(second.attributedCount, 2)
	})
})
