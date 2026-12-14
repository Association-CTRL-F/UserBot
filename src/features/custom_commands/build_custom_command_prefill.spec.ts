import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCustomCommandPrefill } from './build_custom_command_prefill.ts'
import type { CustomCommand } from './custom_command.ts'
import { InvalidCustomCommandError } from './invalid_custom_command_error.ts'

function build(overrides: Partial<CustomCommand> = {}): CustomCommand {
	return {
		id: '1',
		name: 'regles',
		isActive: true,
		content: 'Contenu',
		buttonLabel: null,
		buttonUrl: null,
		triggers: ['regles', 'aide', 'faq'],
		createdBy: '1',
		createdAt: new Date(0),
		updatedBy: null,
		updatedAt: null,
		useCount: 0,
		...overrides,
	}
}

describe('buildCustomCommandPrefill', () => {
	test('préremplit nom, alias, activation et contenu', () => {
		assert.deepEqual(buildCustomCommandPrefill(build()), {
			name: 'regles',
			aliases: 'aide, faq',
			active: '1',
			content: 'Contenu',
			button: '',
		})
	})

	test('reconstitue le champ bouton', () => {
		const prefill = buildCustomCommandPrefill(
			build({ isActive: false, buttonLabel: 'Site', buttonUrl: 'https://exemple.com' }),
		)
		assert.equal(prefill.active, '0')
		assert.equal(prefill.button, 'Site|||https://exemple.com')
	})

	test('refuse un contenu de plus de 4000 caractères', () => {
		assert.throws(
			() => buildCustomCommandPrefill(build({ content: 'a'.repeat(4001) })),
			InvalidCustomCommandError,
		)
		assert.doesNotThrow(() => buildCustomCommandPrefill(build({ content: 'a'.repeat(4000) })))
	})
})
