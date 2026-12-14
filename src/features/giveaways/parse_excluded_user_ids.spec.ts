import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { InvalidExcludedUserIdsError } from './invalid_excluded_user_ids_error.ts'
import { parseExcludedUserIds } from './parse_excluded_user_ids.ts'

describe('parseExcludedUserIds', () => {
	test('lit un tableau d’identifiants', () => {
		assert.deepEqual(parseExcludedUserIds('["1","2"]'), ['1', '2'])
		assert.deepEqual(parseExcludedUserIds('[]'), [])
	})

	test('convertit les nombres en chaînes', () => {
		assert.deepEqual(parseExcludedUserIds('[123]'), ['123'])
	})

	test('refuse un JSON illisible ou un autre type', () => {
		assert.throws(() => parseExcludedUserIds('1,2'), InvalidExcludedUserIdsError)
		assert.throws(() => parseExcludedUserIds('{"a":1}'), InvalidExcludedUserIdsError)
	})
})
