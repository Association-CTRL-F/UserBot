import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveCoinFlip } from './resolve_coin_flip.ts'

describe('resolveCoinFlip', () => {
	test('répartit 49 / 49 / 2 sur les tirages 0 à 99', () => {
		const counts = { Pile: 0, Face: 0, Tranche: 0 }
		for (let roll = 0; roll < 100; roll += 1) {
			counts[resolveCoinFlip(roll)] += 1
		}
		assert.deepEqual(counts, { Pile: 49, Face: 49, Tranche: 2 })
	})

	test('respecte les bornes', () => {
		assert.equal(resolveCoinFlip(48), 'Pile')
		assert.equal(resolveCoinFlip(49), 'Face')
		assert.equal(resolveCoinFlip(97), 'Face')
		assert.equal(resolveCoinFlip(98), 'Tranche')
	})
})
