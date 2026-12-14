import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatDuration } from './format_duration.ts'

describe('formatDuration', () => {
	test('formate les unités simples', () => {
		assert.equal(formatDuration(45_000), '45 s')
		assert.equal(formatDuration(60_000), '1 min')
		assert.equal(formatDuration(2 * 3_600_000), '2 h')
	})

	test('accorde les jours', () => {
		assert.equal(formatDuration(86_400_000), '1 jour')
		assert.equal(formatDuration(2 * 86_400_000), '2 jours')
	})

	test('combine les unités', () => {
		assert.equal(formatDuration(5_400_000), '1 h 30 min')
		assert.equal(formatDuration(86_400_000 + 2 * 3_600_000 + 30_000), '1 jour 2 h 30 s')
	})

	test('gère les durées nulles, négatives et sous la seconde', () => {
		assert.equal(formatDuration(0), '0 s')
		assert.equal(formatDuration(-5), '0 s')
		assert.equal(formatDuration(250), '250 ms')
	})

	test('ignore les millisecondes au-delà de la seconde', () => {
		assert.equal(formatDuration(1_999), '1 s')
	})
})
