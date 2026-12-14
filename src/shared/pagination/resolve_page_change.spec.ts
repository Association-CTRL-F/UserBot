import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parsePageDirection } from './parse_page_direction.ts'
import { resolvePageChange } from './resolve_page_change.ts'

describe('resolvePageChange', () => {
	test('avance et recule', () => {
		assert.equal(resolvePageChange(2, 'next', 5), 3)
		assert.equal(resolvePageChange(2, 'previous', 5), 1)
	})

	test('ne reboucle pas aux extrémités', () => {
		assert.equal(resolvePageChange(1, 'previous', 5), 1)
		assert.equal(resolvePageChange(5, 'next', 5), 5)
	})
})

describe('parsePageDirection', () => {
	test('reconnaît les deux directions pour le bon jeton', () => {
		assert.equal(parsePageDirection('pagination:abc:next', 'abc'), 'next')
		assert.equal(parsePageDirection('pagination:abc:previous', 'abc'), 'previous')
	})

	test('refuse un autre jeton ou une direction inconnue', () => {
		assert.equal(parsePageDirection('pagination:xyz:next', 'abc'), null)
		assert.equal(parsePageDirection('pagination:abc:first', 'abc'), null)
	})
})
