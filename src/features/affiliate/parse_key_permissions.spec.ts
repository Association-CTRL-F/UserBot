import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseKeyPermissions } from './parse_key_permissions.ts'

describe('parseKeyPermissions', () => {
	test('lit un tableau de permissions', () => {
		assert.deepEqual(parseKeyPermissions('["CREATE_URL","READ_URL"]'), [
			'CREATE_URL',
			'READ_URL',
		])
	})

	test('une valeur absente donne aucune permission', () => {
		assert.deepEqual(parseKeyPermissions(null), [])
	})

	test('refuse un JSON invalide ou de mauvaise forme', () => {
		assert.equal(parseKeyPermissions('pas du json'), null)
		assert.equal(parseKeyPermissions('{"CREATE_URL":true}'), null)
		assert.equal(parseKeyPermissions('[1,2]'), null)
	})
})
