import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { escapeInlineCode } from './escape_inline_code.ts'

describe('escapeInlineCode', () => {
	test('remplace les accents graves', () => {
		assert.equal(escapeInlineCode('a`b``c'), 'aˋbˋˋc')
	})

	test('laisse le reste intact', () => {
		assert.equal(escapeInlineCode('2 + 3'), '2 + 3')
	})
})
