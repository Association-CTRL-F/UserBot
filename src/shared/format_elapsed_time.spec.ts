import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatElapsedTime } from './format_elapsed_time.ts'

const NOW = Date.UTC(2026, 5, 15, 12, 0, 0)
const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('formatElapsedTime', () => {
	test('moins d’une minute', () => {
		assert.equal(formatElapsedTime(NOW - 30_000, NOW), "Il y a moins d'une minute")
		assert.equal(formatElapsedTime(NOW, NOW), "Il y a moins d'une minute")
	})

	test('minutes et heures, avec accord au pluriel', () => {
		assert.equal(formatElapsedTime(NOW - MINUTE, NOW), '1 minute')
		assert.equal(formatElapsedTime(NOW - (2 * HOUR + 5 * MINUTE), NOW), '2 heures 5 minutes')
	})

	test('jours', () => {
		assert.equal(formatElapsedTime(NOW - 3 * DAY, NOW), '3 jours')
		assert.equal(formatElapsedTime(NOW - DAY, NOW), '1 jour')
	})

	test('« mois » reste invariable', () => {
		assert.equal(formatElapsedTime(NOW - 62 * DAY, NOW), '2 mois 1 jour')
		assert.equal(formatElapsedTime(NOW - 31 * DAY, NOW), '1 mois')
	})

	test('années, mois et jours', () => {
		const result = formatElapsedTime(NOW - 800 * DAY, NOW)
		assert.match(result, /^2 années \d+ mois( \d+ jours?)?/)
	})

	test('accepte une Date et une chaîne ISO', () => {
		assert.equal(formatElapsedTime(new Date(NOW - 3 * DAY), NOW), '3 jours')
		assert.equal(formatElapsedTime(new Date(NOW - 3 * DAY).toISOString(), NOW), '3 jours')
	})
})
