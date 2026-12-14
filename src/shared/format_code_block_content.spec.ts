import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatCodeBlockContent } from './format_code_block_content.ts'

describe('formatCodeBlockContent', () => {
	test('remplace un contenu vide par un libellé', () => {
		assert.equal(formatCodeBlockContent(null), '[Aucun contenu texte]')
		assert.equal(formatCodeBlockContent('   '), '[Aucun contenu texte]')
	})

	test('neutralise les délimiteurs de bloc de code', () => {
		assert.equal(formatCodeBlockContent('a```b'), 'a\\`\\`\\`b')
	})

	test('tronque sans dépasser la longueur maximale', () => {
		const result = formatCodeBlockContent('x'.repeat(2000), 100)
		assert.equal(result.length, 100)
		assert.ok(result.endsWith(' [...]'))
	})

	test('laisse intact un texte assez court', () => {
		assert.equal(formatCodeBlockContent('bonjour', 100), 'bonjour')
	})
})
