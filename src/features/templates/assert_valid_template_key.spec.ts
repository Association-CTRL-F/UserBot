import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { assertValidTemplateKey } from './assert_valid_template_key.ts'
import { InvalidTemplateError } from './invalid_template_error.ts'

describe('assertValidTemplateKey', () => {
	test('accepte minuscules, chiffres et underscores', () => {
		assert.doesNotThrow(() => {
			assertValidTemplateKey('faq_3')
		})
	})

	test('accepte les clés connues, même avec des majuscules', () => {
		assert.doesNotThrow(() => {
			assertValidTemplateKey('configDescription')
		})
	})

	test('refuse majuscules, séparateur de customId, vide et clé trop longue', () => {
		for (const key of ['Faq', 'a:b', 'a-b', '', 'a b', 'a'.repeat(81)]) {
			assert.throws(
				() => {
					assertValidTemplateKey(key)
				},
				InvalidTemplateError,
				key,
			)
		}
	})
})
