import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { resolveDiceRoll } from './resolve_dice_roll.ts'

describe('resolveDiceRoll', () => {
	test('la surprise tombe uniquement sur un tirage de 0', () => {
		assert.deepEqual(resolveDiceRoll(4, 0), { kind: 'surprise' })
		assert.deepEqual(resolveDiceRoll(4, 1), { kind: 'face', face: 4 })
		assert.deepEqual(resolveDiceRoll(6, 99), { kind: 'face', face: 6 })
	})
})
