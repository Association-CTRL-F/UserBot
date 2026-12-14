import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildFormReplyText } from './build_form_reply_text.ts'

describe('buildFormReplyText', () => {
	test("s'adresse directement à l'auteur quand il se cible lui-même", () => {
		const text = buildFormReplyText({
			isSelf: true,
			memberMention: '<@1>',
			channelMention: null,
		})
		assert.ok(text.startsWith('Formulaire envoyé en message privé'))
		assert.match(text, /c'est une arnaque/)
	})

	test('mentionne le membre et le salon de retour', () => {
		const text = buildFormReplyText({
			isSelf: false,
			memberMention: '<@1>',
			channelMention: '<#2>',
		})
		assert.match(
			text,
			/^<@1>, remplis le formulaire reçu en message privé puis poste le dans <#2> 👌/,
		)
		assert.match(text, /c'est une arnaque/)
	})

	test('omet le salon quand il est inconnu', () => {
		const text = buildFormReplyText({
			isSelf: false,
			memberMention: '<@1>',
			channelMention: null,
		})
		assert.ok(text.startsWith('<@1>, remplis le formulaire reçu en message privé 👌'))
	})
})
