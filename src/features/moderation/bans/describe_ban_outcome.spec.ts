import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeBanOutcome } from './describe_ban_outcome.ts'

const okResult = { dmStatus: 'sent', banLogSaved: true, logPosted: true } as const

describe('describeBanOutcome', () => {
	test('ne dit rien quand tout a réussi sans preuve', () => {
		assert.equal(
			describeBanOutcome({ result: okResult, proofMissing: false, hasProof: false }),
			'',
		)
	})

	test('signale chaque échec de trace sans cacher le ban', () => {
		const text = describeBanOutcome({
			result: { dmStatus: 'blocked', banLogSaved: false, logPosted: false },
			proofMissing: false,
			hasProof: false,
		})
		assert.match(text, /bloqués/)
		assert.match(text, /base de modération/)
		assert.match(text, /n'a pas pu être publié/)
	})

	test('mentionne la preuve jointe ou manquante', () => {
		assert.match(
			describeBanOutcome({ result: okResult, proofMissing: false, hasProof: true }),
			/jointe au log/,
		)
		assert.match(
			describeBanOutcome({ result: okResult, proofMissing: true, hasProof: true }),
			/n'a pas pu être récupérée/,
		)
	})
})
