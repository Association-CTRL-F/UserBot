import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { messageSpanAttributes } from './message_span_attributes.ts'

describe('messageSpanAttributes', () => {
	test('inclut l’identifiant de l’auteur quand il est présent', () => {
		assert.deepEqual(
			messageSpanAttributes({
				id: '123456789012345678',
				channelId: '223456789012345678',
				author: { id: '323456789012345678' },
			}),
			{
				'discord.message.id': '123456789012345678',
				'discord.channel.id': '223456789012345678',
				'discord.user.id': '323456789012345678',
			},
		)
	})

	test('omet l’auteur d’un message partiel sans auteur', () => {
		for (const author of [null, undefined]) {
			assert.deepEqual(
				messageSpanAttributes({
					id: '123456789012345678',
					channelId: '223456789012345678',
					author,
				}),
				{
					'discord.message.id': '123456789012345678',
					'discord.channel.id': '223456789012345678',
				},
			)
		}
	})
})
