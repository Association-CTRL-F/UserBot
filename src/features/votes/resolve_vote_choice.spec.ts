import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveVoteChoice } from './resolve_vote_choice.ts'

describe('resolveVoteChoice', () => {
	test('lit le choix des boutons vote:yes, vote:wait et vote:no', () => {
		assert.equal(resolveVoteChoice(['yes']), 'yes')
		assert.equal(resolveVoteChoice(['wait']), 'wait')
		assert.equal(resolveVoteChoice(['no']), 'no')
	})

	test('refuse tout le reste', () => {
		for (const args of [[], ['maybe'], [''], ['yes', '1']]) {
			assert.equal(resolveVoteChoice(args), null, args.join(':'))
		}
	})
})
