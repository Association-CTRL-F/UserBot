import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCommandNameChoices } from './build_command_name_choices.ts'

const COMMANDS = [
	{ name: 'aide', isActive: true },
	{ name: 'faq', isActive: true },
	{ name: 'raide', isActive: false },
	{ name: 'regles', isActive: true },
]

describe('buildCommandNameChoices', () => {
	test('met en tête les noms qui commencent par la saisie, puis ceux qui la contiennent', () => {
		assert.deepEqual(
			buildCommandNameChoices(COMMANDS, ' AI', 'all').map((choice) => choice.value),
			['aide', 'raide'],
		)
	})

	test('signale une commande désactivée sans changer sa valeur', () => {
		assert.deepEqual(buildCommandNameChoices(COMMANDS, 'raide', 'all'), [
			{ name: 'raide (désactivée)', value: 'raide' },
		])
	})

	test('ne propose que les commandes à activer ou à désactiver', () => {
		assert.deepEqual(
			buildCommandNameChoices(COMMANDS, '', 'inactive').map((choice) => choice.value),
			['raide'],
		)
		assert.deepEqual(
			buildCommandNameChoices(COMMANDS, '', 'active').map((choice) => choice.value),
			['aide', 'faq', 'regles'],
		)
	})

	test('se limite à 25 propositions', () => {
		const many = Array.from({ length: 40 }, (_, index) => ({
			name: `cmd${index}`,
			isActive: true,
		}))
		assert.equal(buildCommandNameChoices(many, 'cmd', 'all').length, 25)
	})
})
