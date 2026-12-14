import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeJoinBanDmReaction } from './describe_join_ban_dm_reaction.ts'

describe('describeJoinBanDmReaction', () => {
	test('associe une réaction à chaque issue du message privé', () => {
		assert.equal(describeJoinBanDmReaction('sent'), '📩')
		assert.equal(describeJoinBanDmReaction('blocked'), '⛔')
		assert.equal(describeJoinBanDmReaction('failed'), '⚠️')
		assert.equal(describeJoinBanDmReaction('member_not_found'), '⚠️')
		assert.equal(describeJoinBanDmReaction('not_requested'), null)
	})
})
