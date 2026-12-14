import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { ModerationInvalidInputError } from '../moderation_invalid_input_error.ts'
import { parseMemberIds } from './parse_member_ids.ts'

describe('parseMemberIds', () => {
	test('lit des mentions et des identifiants mélangés', () => {
		assert.deepEqual(
			parseMemberIds('<@123456789012345678> 223456789012345678, <@!323456789012345678>'),
			['123456789012345678', '223456789012345678', '323456789012345678'],
		)
	})

	test('dédoublonne', () => {
		assert.deepEqual(parseMemberIds('123456789012345678 <@123456789012345678>'), [
			'123456789012345678',
		])
	})

	test('refuse une liste vide', () => {
		assert.throws(() => parseMemberIds('personne'), ModerationInvalidInputError)
	})

	test('refuse plus de 25 membres mais accepte exactement 25', () => {
		const build = (count: number): string =>
			Array.from({ length: count }, (_, index) =>
				String(100000000000000000n + BigInt(index)),
			).join(' ')
		assert.equal(parseMemberIds(build(25)).length, 25)
		assert.throws(() => parseMemberIds(build(26)), ModerationInvalidInputError)
	})
})
