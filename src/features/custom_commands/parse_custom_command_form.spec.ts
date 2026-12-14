import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { InvalidCustomCommandError } from './invalid_custom_command_error.ts'
import { parseCustomCommandForm } from './parse_custom_command_form.ts'
import type { CustomCommandFormInput } from './parse_custom_command_form.ts'

function build(overrides: Partial<CustomCommandFormInput> = {}): CustomCommandFormInput {
	return {
		name: 'Regles',
		aliases: '',
		active: '1',
		content: ' Bonjour ',
		button: '',
		...overrides,
	}
}

describe('parseCustomCommandForm', () => {
	test('normalise le nom et le contenu', () => {
		assert.deepEqual(parseCustomCommandForm(build()), {
			name: 'regles',
			aliases: [],
			isActive: true,
			content: 'Bonjour',
			buttonLabel: null,
			buttonUrl: null,
		})
	})

	test('sépare les alias par virgules ou espaces, sans doublon ni le nom', () => {
		const fields = parseCustomCommandForm(build({ aliases: 'Aide, aide  faq,regles' }))
		assert.deepEqual(fields.aliases, ['aide', 'faq'])
	})

	test('refuse un nom ou un alias non alphanumérique', () => {
		assert.throws(
			() => parseCustomCommandForm(build({ name: 'a-b' })),
			InvalidCustomCommandError,
		)
		assert.throws(
			() => parseCustomCommandForm(build({ aliases: 'ok,a_b' })),
			InvalidCustomCommandError,
		)
	})

	test('refuse une activation autre que 0 ou 1', () => {
		assert.throws(
			() => parseCustomCommandForm(build({ active: 'oui' })),
			InvalidCustomCommandError,
		)
		assert.equal(parseCustomCommandForm(build({ active: '0' })).isActive, false)
	})

	test('refuse un contenu vide', () => {
		assert.throws(
			() => parseCustomCommandForm(build({ content: '  ' })),
			InvalidCustomCommandError,
		)
	})

	test('lit un bouton Texte|||Lien', () => {
		const fields = parseCustomCommandForm(build({ button: ' Site ||| https://exemple.com ' }))
		assert.equal(fields.buttonLabel, 'Site')
		assert.equal(fields.buttonUrl, 'https://exemple.com')
	})

	test('refuse un bouton mal formé, un lien non http(s) ou un texte trop long', () => {
		for (const button of [
			'Site',
			'|||https://exemple.com',
			'Site|||',
			'A|||https://x.fr|||B',
			'Site|||ftp://exemple.com',
			'Site|||pas un lien',
			`${'a'.repeat(81)}|||https://exemple.com`,
		]) {
			assert.throws(
				() => parseCustomCommandForm(build({ button })),
				InvalidCustomCommandError,
				button,
			)
		}
	})
})
