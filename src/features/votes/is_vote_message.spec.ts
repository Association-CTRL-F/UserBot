import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isVoteMessage } from './is_vote_message.ts'

const BOT_ID = 'bot'
const voteEmbeds = [{ fields: [{ name: 'Proposition' }] }]

describe('isVoteMessage', () => {
	test('accepte un message du bot avec le champ Proposition', () => {
		assert.equal(isVoteMessage({ author: { id: BOT_ID }, embeds: voteEmbeds }, BOT_ID), true)
	})

	test('refuse le message d’un autre auteur', () => {
		assert.equal(isVoteMessage({ author: { id: 'autre' }, embeds: voteEmbeds }, BOT_ID), false)
	})

	test('refuse un message du bot sans embed de vote', () => {
		assert.equal(isVoteMessage({ author: { id: BOT_ID }, embeds: [] }, BOT_ID), false)
		assert.equal(
			isVoteMessage(
				{ author: { id: BOT_ID }, embeds: [{ fields: [{ name: 'Autre' }] }] },
				BOT_ID,
			),
			false,
		)
	})
})
