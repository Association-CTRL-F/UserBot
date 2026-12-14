import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { canEditVote } from './can_edit_vote.ts'

describe('canEditVote', () => {
	test('autorise l’auteur d’origine', () => {
		assert.equal(
			canEditVote({ originalAuthorId: 'u1', editorId: 'u1', editorCanManageMessages: false }),
			true,
		)
	})

	test('refuse un autre membre, même modérateur', () => {
		assert.equal(
			canEditVote({ originalAuthorId: 'u1', editorId: 'u2', editorCanManageMessages: true }),
			false,
		)
	})

	test('sans auteur connu, exige Gérer les messages', () => {
		assert.equal(
			canEditVote({ originalAuthorId: null, editorId: 'u2', editorCanManageMessages: false }),
			false,
		)
		assert.equal(
			canEditVote({ originalAuthorId: null, editorId: 'u2', editorCanManageMessages: true }),
			true,
		)
	})
})
