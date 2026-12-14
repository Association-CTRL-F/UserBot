import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isSpamRelevantEdit } from './is_spam_relevant_edit.ts'

const EDITED_AT = 1_000_000

function version(content: string, attachmentIds: readonly string[] = []) {
	return { content, attachmentIds }
}

describe('isSpamRelevantEdit', () => {
	test('un texte modifié par son auteur est inspecté', () => {
		assert.equal(isSpamRelevantEdit(version('salut'), version('arnaque'), EDITED_AT), true)
	})

	test('une pièce jointe retirée ou remplacée est inspectée', () => {
		assert.equal(
			isSpamRelevantEdit(version('a', ['1', '2']), version('a', ['1']), EDITED_AT),
			true,
		)
		assert.equal(isSpamRelevantEdit(version('a', ['1']), version('a', ['3']), EDITED_AT), true)
	})

	test('une mise à jour sans modification par l’auteur est ignorée (aperçu de lien)', () => {
		assert.equal(isSpamRelevantEdit(version('a'), version('b'), null), false)
	})

	test('une modification qui ne change ni texte ni pièces jointes est ignorée', () => {
		assert.equal(isSpamRelevantEdit(version('a', ['1']), version('a', ['1']), EDITED_AT), false)
	})

	test('sans ancienne version connue, la modification est inspectée', () => {
		assert.equal(isSpamRelevantEdit(null, version('a'), EDITED_AT), true)
	})
})
