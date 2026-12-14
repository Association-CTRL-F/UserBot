import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { findJoinBanEmote } from './find_join_ban_emote.ts'

const EMOTES = [
	{ key: '🔨', reason: 'Raison 1' },
	{ key: '123456789123456789', reason: 'Raison 2' },
]

describe('findJoinBanEmote', () => {
	test('trouve un emoji Unicode par son nom', () => {
		assert.equal(findJoinBanEmote(EMOTES, { id: null, name: '🔨' })?.reason, 'Raison 1')
	})

	test('trouve un emoji personnalisé par son identifiant', () => {
		const emote = findJoinBanEmote(EMOTES, { id: '123456789123456789', name: 'ban' })
		assert.equal(emote?.reason, 'Raison 2')
	})

	test('ignore un emoji non configuré', () => {
		assert.equal(findJoinBanEmote(EMOTES, { id: null, name: '👍' }), null)
	})
})
