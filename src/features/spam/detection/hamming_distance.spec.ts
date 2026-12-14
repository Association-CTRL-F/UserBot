import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { hammingDistance } from './hamming_distance.ts'

describe('hammingDistance', () => {
	test('compte les bits différents', () => {
		assert.equal(hammingDistance('101010', '101010'), 0)
		assert.equal(hammingDistance('101010', '010101'), 6)
		assert.equal(hammingDistance('1100', '1111'), 2)
	})

	test('renvoie Infinity pour des empreintes incomparables', () => {
		assert.equal(hammingDistance('101', '1010'), Number.POSITIVE_INFINITY)
		assert.equal(hammingDistance('', ''), Number.POSITIVE_INFINITY)
		assert.equal(hammingDistance('', '1'), Number.POSITIVE_INFINITY)
	})
})
