import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { describe, test } from 'node:test'
import { parseDuration } from './parse_duration.ts'

type MsParser = (value: string) => number | undefined

/** Le paquet `ms` (référence de comparaison) ; les tests de parité sont ignorés s'il est retiré. */
function loadMs(): MsParser | null {
	try {
		const loaded: unknown = createRequire(import.meta.url)('ms')
		if (typeof loaded !== 'function') {
			return null
		}
		return (value) => {
			const result: unknown = Reflect.apply(loaded, undefined, [value])
			return typeof result === 'number' ? result : undefined
		}
	} catch {
		return null
	}
}

const ms = loadMs()

describe('parseDuration', () => {
	test('lit les unités simples', () => {
		assert.equal(parseDuration('30s'), 30_000)
		assert.equal(parseDuration('10m'), 600_000)
		assert.equal(parseDuration('2h'), 7_200_000)
		assert.equal(parseDuration('1d'), 86_400_000)
		assert.equal(parseDuration('1w'), 604_800_000)
	})

	test('lit les décimaux', () => {
		assert.equal(parseDuration('1.5h'), 5_400_000)
		assert.equal(parseDuration('.5s'), 500)
	})

	test('lit les unités en toutes lettres, avec ou sans espace', () => {
		assert.equal(parseDuration('2 days'), 172_800_000)
		assert.equal(parseDuration('3 minutes'), 180_000)
		assert.equal(parseDuration('1 hour'), 3_600_000)
		assert.equal(parseDuration('1 YEAR'), 31_557_600_000)
	})

	test('un nombre seul vaut des millisecondes', () => {
		assert.equal(parseDuration('1500'), 1500)
		assert.equal(parseDuration('250ms'), 250)
	})

	test('lit les combinaisons', () => {
		assert.equal(parseDuration('1h30m'), 5_400_000)
		assert.equal(parseDuration('1h 30m'), 5_400_000)
		assert.equal(parseDuration('2 days 3 hours'), 183_600_000)
		assert.equal(parseDuration('1d12h30m15s'), 131_415_000)
	})

	test('lit les unités françaises', () => {
		assert.equal(parseDuration('2 jours'), 172_800_000)
		assert.equal(parseDuration('1j'), 86_400_000)
		assert.equal(parseDuration('3 heures 15 min'), 11_700_000)
		assert.equal(parseDuration('2 semaines'), 1_209_600_000)
	})

	test('ignore la casse et les espaces autour', () => {
		assert.equal(parseDuration('  10M  '), 600_000)
	})

	test('refuse les saisies invalides', () => {
		for (const value of [
			'',
			'   ',
			'abc',
			'h',
			'10x',
			'1h30',
			'1 2h',
			'1..5h',
			'1.h',
			'1mois',
		]) {
			assert.equal(parseDuration(value), null, value)
		}
	})

	test('refuse les durées nulles ou négatives', () => {
		assert.equal(parseDuration('0'), null)
		assert.equal(parseDuration('0s'), null)
		assert.equal(parseDuration('-5m'), null)
	})

	test('refuse les saisies trop longues ou démesurées', () => {
		assert.equal(parseDuration(`${'1'.repeat(101)}s`), null)
		assert.equal(parseDuration('1000y'), null)
		assert.equal(parseDuration('99999999999999999999999d'), null)
	})

	test(
		'donne le même résultat que le paquet ms sur ses saisies valides',
		{ skip: ms === null },
		() => {
			const cases = [
				'1s',
				'30s',
				'10m',
				'2h',
				'1d',
				'1w',
				'1y',
				'1.5h',
				'.5m',
				'2.5d',
				'0.25h',
				'100',
				'5ms',
				'5 ms',
				'2 days',
				'3 minutes',
				'1 hour',
				'4 hrs',
				'2 weeks',
				'3 secs',
				'1 year',
				'2 yrs',
				'10 MINS',
				'1 Day',
				'7 d',
				'1.1s',
				'123456789ms',
			]
			for (const value of cases) {
				const expected = ms?.(value)
				assert.ok(expected !== undefined, value)
				assert.equal(parseDuration(value), Math.round(expected), value)
			}
		},
	)

	test('refuse ce que le paquet ms refuse', { skip: ms === null }, () => {
		for (const value of ['abc', '10x', '1..5h', '1.h', 'h']) {
			assert.equal(ms?.(value), undefined, value)
			assert.equal(parseDuration(value), null, value)
		}
	})
})
