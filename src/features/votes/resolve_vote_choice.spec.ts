import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveVoteChoice } from './resolve_vote_choice.ts'

describe('resolveVoteChoice', () => {
	test('lit les customIds actuels', () => {
		assert.equal(resolveVoteChoice('vote:yes'), 'yes')
		assert.equal(resolveVoteChoice('vote:wait'), 'wait')
		assert.equal(resolveVoteChoice('vote:no'), 'no')
	})

	test('lit les alias historiques', () => {
		assert.equal(resolveVoteChoice('yes'), 'yes')
		assert.equal(resolveVoteChoice('wait'), 'wait')
		assert.equal(resolveVoteChoice('no'), 'no')
	})

	test('refuse tout le reste', () => {
		for (const customId of ['vote', 'vote:maybe', 'vote:', 'maybe', 'yes:1', '']) {
			assert.equal(resolveVoteChoice(customId), null, customId)
		}
	})
})
