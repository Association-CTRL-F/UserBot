import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { InvalidCustomCommandError } from './invalid_custom_command_error.ts'
import { parseCustomCommandForm } from './parse_custom_command_form.ts'
import type { CustomCommandFormInput } from './parse_custom_command_form.ts'

function build(overrides: Partial<CustomCommandFormInput> = {}): CustomCommandFormInput {
	return {
		name: 'Regles',
		aliases: '',
		content: ' Bonjour ',
		buttonLabel: '',
		buttonUrl: '',
		...overrides,
	}
}

function rejection(overrides: Partial<CustomCommandFormInput>): string {
	try {
		parseCustomCommandForm(build(overrides))
	} catch (error) {
		assert.ok(error instanceof InvalidCustomCommandError)
		return error.message
	}
	assert.fail('le formulaire aurait dû être refusé')
}

describe('parseCustomCommandForm', () => {
	test('normalise le nom et le contenu, sans bouton', () => {
		assert.deepEqual(parseCustomCommandForm(build()), {
			name: 'regles',
			aliases: [],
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
		assert.match(rejection({ name: 'a-b' }), /nom de commande/)
		assert.match(rejection({ aliases: 'ok,a_b' }), /alias/)
	})

	test('refuse un contenu vide', () => {
		assert.match(rejection({ content: '  ' }), /vide/)
	})

	test('lit le texte et le lien du bouton, sans les espaces autour', () => {
		const fields = parseCustomCommandForm(
			build({ buttonLabel: ' Site ', buttonUrl: ' https://exemple.com ' }),
		)
		assert.equal(fields.buttonLabel, 'Site')
		assert.equal(fields.buttonUrl, 'https://exemple.com')
	})

	test('dit ce qui manque quand le bouton est incomplet', () => {
		assert.match(rejection({ buttonLabel: 'Site' }), /pas de lien/)
		assert.match(rejection({ buttonUrl: 'https://exemple.com' }), /pas de texte/)
	})

	test('refuse un lien non http(s), invalide ou trop long, et un texte trop long', () => {
		const label = 'Site'
		assert.match(rejection({ buttonLabel: label, buttonUrl: 'ftp://exemple.com' }), /http/)
		assert.match(rejection({ buttonLabel: label, buttonUrl: 'pas un lien' }), /pas valide/)
		assert.match(
			rejection({ buttonLabel: label, buttonUrl: `https://exemple.com/${'a'.repeat(500)}` }),
			/512/,
		)
		assert.match(
			rejection({ buttonLabel: 'a'.repeat(81), buttonUrl: 'https://exemple.com' }),
			/80/,
		)
	})
})
