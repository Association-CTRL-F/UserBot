import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildVoteCountsDescription } from './build_vote_counts_description.ts'

describe('buildVoteCountsDescription', () => {
	test('liste les trois compteurs', () => {
		assert.equal(
			buildVoteCountsDescription({ yes: 3, wait: 0, no: 12 }),
			'✅ : 3\n⌛ : 0\n❌ : 12',
		)
	})
})
