import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { InvalidJoinBanEmotesError } from './invalid_join_ban_emotes_error.ts'
import { parseJoinBanEmotes } from './parse_join_ban_emotes.ts'

describe('parseJoinBanEmotes', () => {
	test('lit les paires emoji / raison', () => {
		assert.deepEqual(
			parseJoinBanEmotes([
				['🔨', 'Raison 1'],
				['123456789123456789', 'Raison 2'],
			]),
			[
				{ key: '🔨', reason: 'Raison 1' },
				{ key: '123456789123456789', reason: 'Raison 2' },
			],
		)
	})

	test('ignore les emojis en double en gardant la première raison', () => {
		const emotes = parseJoinBanEmotes([
			['1', 'Raison 3'],
			['1', 'Raison 4'],
		])
		assert.deepEqual(emotes, [{ key: '1', reason: 'Raison 3' }])
	})

	for (const [label, raw] of [
		['un objet', {}],
		['une paire incomplète', [['🔨']]],
		['une raison vide', [['🔨', ' ']]],
		['une liste vide', []],
	] as const) {
		test(`refuse ${label}`, () => {
			assert.throws(() => parseJoinBanEmotes(raw), InvalidJoinBanEmotesError)
			assert.throws(() => parseJoinBanEmotes(raw), { code: 'INVALID_JOIN_BAN_EMOTES' })
		})
	}
})
