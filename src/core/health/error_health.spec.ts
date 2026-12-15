import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { Logger } from '../logger/logger.ts'
import { withErrorCounting } from '../logger/with_error_counting.ts'
import { describeErrorHealth } from './describe_error_health.ts'
import { createErrorWindow } from './error_window.ts'

function fakeClock(start = 0): { readonly now: () => number; advance: (ms: number) => void } {
	let current = start
	return {
		now: () => current,
		advance: (ms) => {
			current += ms
		},
	}
}

describe('createErrorWindow', () => {
	test('compte les erreurs de la fenêtre et oublie les plus anciennes', () => {
		const clock = fakeClock()
		const window = createErrorWindow(1000, clock.now)
		window.record()
		clock.advance(600)
		window.record()
		assert.equal(window.count(), 2)
		clock.advance(400)
		assert.equal(window.count(), 1)
		clock.advance(600)
		assert.equal(window.count(), 0)
	})

	test('reste bornée pendant une avalanche', () => {
		const window = createErrorWindow(60_000, () => 0)
		for (let index = 0; index < 20_000; index += 1) {
			window.record()
		}
		assert.equal(window.count(), 10_000)
	})
})

describe('describeErrorHealth', () => {
	test('200 sous le seuil', () => {
		assert.deepEqual(describeErrorHealth(4, 5, 15), {
			httpStatus: 200,
			body: { status: 'ok', errors: 4, threshold: 5, windowMinutes: 15 },
		})
	})

	test('503 dès que le seuil est atteint', () => {
		const health = describeErrorHealth(5, 5, 15)
		assert.equal(health.httpStatus, 503)
		assert.equal(health.body.status, 'too_many_errors')
	})
})

describe('withErrorCounting', () => {
	test('compte error et fatal, pas les autres niveaux, et transmet chaque ligne', () => {
		const written: string[] = []
		const base: Logger = {
			debug: (_context, message) => written.push(`debug ${message}`),
			info: (_context, message) => written.push(`info ${message}`),
			warn: (_context, message) => written.push(`warn ${message}`),
			error: (_context, message) => written.push(`error ${message}`),
			fatal: (_context, message) => written.push(`fatal ${message}`),
		}
		const window = createErrorWindow(60_000, () => 0)
		const logger = withErrorCounting(base, window)
		logger.info({}, 'a')
		logger.warn({}, 'b')
		logger.error({}, 'c')
		logger.fatal({}, 'd')
		assert.equal(window.count(), 2)
		assert.deepEqual(written, ['info a', 'warn b', 'error c', 'fatal d'])
	})
})
