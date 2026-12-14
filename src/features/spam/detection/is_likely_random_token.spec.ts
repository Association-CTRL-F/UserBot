import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isLikelyRandomToken } from './is_likely_random_token.ts'

describe('isLikelyRandomToken', () => {
	test('reconnaît les identifiants aléatoires', () => {
		for (const token of ['x8k2j4h1', 'p9w3z7q5', 'abc12', 'zxcvbnmqwrt', 'qwertyuiopasdf']) {
			assert.equal(isLikelyRandomToken(token), true, token)
		}
	})

	test('laisse passer les mots normaux et les mots trop courts', () => {
		for (const token of ['bonjour', 'ordinateur', 'merci', 'salut', 'ab1', 'xk9z', '']) {
			assert.equal(isLikelyRandomToken(token), false, token)
		}
	})
})
