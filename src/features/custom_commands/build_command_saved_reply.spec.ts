import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCommandSavedReply } from './build_command_saved_reply.ts'
import type { CustomCommandFields } from './custom_command_fields.ts'

function build(overrides: Partial<CustomCommandFields> = {}): CustomCommandFields {
	return {
		name: 'regles',
		aliases: [],
		isActive: true,
		content: 'Contenu',
		buttonLabel: null,
		buttonUrl: null,
		...overrides,
	}
}

describe('buildCommandSavedReply', () => {
	test('affiche le statut, les alias et le contenu', () => {
		const { content } = buildCommandSavedReply('créée', build({ aliases: ['aide', 'faq'] }))
		assert.match(content, /a bien été créée et est \*\*activée\*\*/)
		assert.match(content, /aide,faq/)
		assert.ok(content.endsWith('Contenu'))
	})

	test('tronque un contenu trop long pour tenir dans 2000 caractères', () => {
		const { content } = buildCommandSavedReply('modifiée', build({ content: 'a'.repeat(4000) }))
		assert.equal(content.length, 2000)
		assert.ok(content.endsWith('[...]'))
	})

	test('ajoute le bouton lien seulement si présent', () => {
		assert.equal(buildCommandSavedReply('créée', build()).components.length, 0)
		const reply = buildCommandSavedReply(
			'créée',
			build({ buttonLabel: 'Site', buttonUrl: 'https://exemple.com' }),
		)
		assert.equal(reply.components.length, 1)
	})
})
