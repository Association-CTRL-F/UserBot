import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatCommandListField } from './format_command_list_field.ts'

describe('formatCommandListField', () => {
	test('garde un contenu court tel quel', () => {
		assert.deepEqual(formatCommandListField('regles', 'Bonjour'), {
			name: 'regles',
			value: 'Bonjour',
		})
	})

	test('garde un contenu de exactement 100 caractères', () => {
		assert.equal(formatCommandListField('a', 'x'.repeat(100)).value, 'x'.repeat(100))
	})

	test('tronque au-delà de 100 caractères', () => {
		assert.equal(formatCommandListField('a', 'x'.repeat(101)).value, `${'x'.repeat(100)} [...]`)
	})
})
