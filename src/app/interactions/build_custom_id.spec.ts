import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCustomId } from './build_custom_id.ts'
import { InvalidCustomIdError } from './invalid_custom_id_error.ts'
import { parseCustomId } from './parse_custom_id.ts'

describe('customId', () => {
	test('construit puis relit un customId', () => {
		const customId = buildCustomId('spam-action', 'ban', '42')
		assert.equal(customId, 'spam-action:ban:42')
		assert.deepEqual(parseCustomId(customId), { prefix: 'spam-action', args: ['ban', '42'] })
	})

	test('relit un customId sans argument', () => {
		assert.deepEqual(parseCustomId('yes'), { prefix: 'yes', args: [] })
	})

	test('refuse un « : » dans une partie', () => {
		assert.throws(() => buildCustomId('vote', 'a:b'), InvalidCustomIdError)
		assert.throws(() => buildCustomId('vo:te'), InvalidCustomIdError)
	})

	test('refuse une partie vide', () => {
		assert.throws(() => buildCustomId('vote', ''), InvalidCustomIdError)
	})

	test('refuse plus de 100 caractères', () => {
		assert.throws(() => buildCustomId('vote', 'x'.repeat(100)), InvalidCustomIdError)
		assert.equal(buildCustomId('v', 'x'.repeat(98)).length, 100)
	})
})
