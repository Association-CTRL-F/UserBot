import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { splitMessageText } from './split_message_text.ts'

describe('splitMessageText', () => {
	test('garde un texte court en un seul morceau', () => {
		assert.deepEqual(splitMessageText('bonjour', 2000), ['bonjour'])
	})

	test('ne renvoie rien pour un texte vide', () => {
		assert.deepEqual(splitMessageText('  \n ', 2000), [])
	})

	test('coupe de préférence aux sauts de ligne', () => {
		assert.deepEqual(splitMessageText('aaaa\nbbbb\ncccc', 9), ['aaaa\nbbbb', 'cccc'])
	})

	test('coupe aux espaces à défaut de saut de ligne', () => {
		assert.deepEqual(splitMessageText('aaaa bbbb cccc', 9), ['aaaa bbbb', 'cccc'])
	})

	test('coupe en pleine ligne quand rien ne sépare le texte', () => {
		assert.deepEqual(splitMessageText('abcdefghij', 4), ['abcd', 'efgh', 'ij'])
	})

	test('respecte la limite sur un long texte', () => {
		const text = Array.from({ length: 500 }, (_, index) => `ligne ${index}`).join('\n')
		const chunks = splitMessageText(text)
		assert.ok(chunks.length > 1)
		assert.ok(chunks.every((chunk) => chunk.length <= 2000))
		assert.equal(chunks.join('\n'), text)
	})
})
