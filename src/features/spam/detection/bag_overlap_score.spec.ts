import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { bagOverlapScore } from './bag_overlap_score.ts'

describe('bagOverlapScore', () => {
	test('renvoie 1 pour des ensembles identiques', () => {
		assert.equal(bagOverlapScore(['a', 'b'], ['b', 'a']), 1)
	})

	test('divise par la taille du plus petit ensemble', () => {
		assert.equal(bagOverlapScore(['a', 'b', 'c', 'd'], ['a']), 1)
		assert.equal(bagOverlapScore(['a', 'b'], ['a', 'c']), 0.5)
	})

	test('tient compte des doublons', () => {
		assert.equal(bagOverlapScore(['a', 'a'], ['a', 'b']), 0.5)
		assert.equal(bagOverlapScore(['a', 'a'], ['a', 'a']), 1)
	})

	test('ignore les valeurs vides et renvoie 0 sans élément', () => {
		assert.equal(bagOverlapScore([], ['a']), 0)
		assert.equal(bagOverlapScore(['', ''], ['', '']), 0)
		assert.equal(bagOverlapScore(['a'], ['b']), 0)
	})
})
