import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildCommandSavedReply } from './build_command_saved_reply.ts'
import type { CustomCommandFields } from './custom_command_fields.ts'

function build(overrides: Partial<CustomCommandFields> = {}): CustomCommandFields {
	return {
		name: 'regles',
		aliases: [],
		content: 'Contenu',
		buttonLabel: null,
		buttonUrl: null,
		...overrides,
	}
}

describe('buildCommandSavedReply', () => {
	test('affiche le statut, les alias et le contenu', () => {
		const { content } = buildCommandSavedReply(
			'créée',
			build({ aliases: ['aide', 'faq'] }),
			true,
		)
		assert.match(content, /a bien été créée et est \*\*activée\*\*/)
		assert.match(content, /aide,faq/)
		assert.ok(content.endsWith('Contenu'))
	})

	test('tronque un contenu trop long pour tenir dans 2000 caractères', () => {
		const { content } = buildCommandSavedReply(
			'modifiée',
			build({ content: 'a'.repeat(4000) }),
			true,
		)
		assert.equal(content.length, 2000)
		assert.ok(content.endsWith('[...]'))
	})

	test('ajoute le bouton lien seulement si présent', () => {
		assert.equal(buildCommandSavedReply('créée', build(), true).components.length, 0)
		const reply = buildCommandSavedReply(
			'créée',
			build({ buttonLabel: 'Site', buttonUrl: 'https://exemple.com' }),
			true,
		)
		assert.equal(reply.components.length, 1)
	})

	test('annonce une commande modifiée qui reste désactivée', () => {
		const { content } = buildCommandSavedReply('modifiée', build(), false)
		assert.match(content, /a bien été modifiée et est \*\*désactivée\*\*/)
	})
})
