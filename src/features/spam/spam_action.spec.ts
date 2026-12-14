import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { parseSpamAction } from './spam_action.ts'

describe('parseSpamAction', () => {
	test('reconnaît les trois actions', () => {
		assert.equal(parseSpamAction('ban'), 'ban')
		assert.equal(parseSpamAction('lift'), 'lift')
		assert.equal(parseSpamAction('keep'), 'keep')
	})

	test('refuse toute autre valeur', () => {
		assert.equal(parseSpamAction('kick'), null)
		assert.equal(parseSpamAction(''), null)
		assert.equal(parseSpamAction(undefined), null)
	})
})
