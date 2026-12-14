import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatDiscordTimestamp } from './format_discord_timestamp.ts'

describe('formatDiscordTimestamp', () => {
	test('formate une date en secondes Unix', () => {
		assert.equal(formatDiscordTimestamp(new Date('2024-01-01T00:00:00.000Z')), '<t:1704067200>')
	})

	test('arrondit à la seconde la plus proche', () => {
		assert.equal(formatDiscordTimestamp(1_704_067_200_499), '<t:1704067200>')
		assert.equal(formatDiscordTimestamp(1_704_067_200_500), '<t:1704067201>')
	})

	test('accepte une chaîne et le mode relatif', () => {
		assert.equal(formatDiscordTimestamp('2024-01-01T00:00:00.000Z', true), '<t:1704067200:R>')
	})
})
