import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildTemplateChoices } from './build_template_choices.ts'

const templates = [
	{ key: 'ban', isGlobalDefault: false },
	{ key: 'ban_scam', isGlobalDefault: true },
	{ key: 'perso', isGlobalDefault: true },
]

describe('buildTemplateChoices', () => {
	test('filtre sur la clé sans tenir compte de la casse', () => {
		assert.deepEqual(
			buildTemplateChoices(templates, ' B').map((choice) => choice.value),
			['ban', 'ban_scam'],
		)
	})

	test('décrit les clés connues et signale les modèles modifiés', () => {
		const [ban] = buildTemplateChoices(templates, 'ban')
		assert.match(ban?.name ?? '', /^ban — .+ \(modifié\)$/)
		assert.equal(
			buildTemplateChoices(templates, 'perso')[0]?.name,
			'perso — Modèle personnalisé',
		)
	})

	test('limite à 25 propositions de 100 caractères', () => {
		const many = Array.from({ length: 40 }, (_, index) => ({
			key: `cle_${index}`,
			isGlobalDefault: true,
		}))
		const choices = buildTemplateChoices(many, '')
		assert.equal(choices.length, 25)
		assert.ok(choices.every((choice) => choice.name.length <= 100))
	})
})
