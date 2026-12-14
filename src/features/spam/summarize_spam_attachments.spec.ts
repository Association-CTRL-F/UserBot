import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { summarizeSpamAttachments } from './summarize_spam_attachments.ts'

describe('summarizeSpamAttachments', () => {
	test('une ligne par salon, noms identiques regroupés', () => {
		const lines = summarizeSpamAttachments([
			{ name: 'image.png', channelId: '1' },
			{ name: 'image.png', channelId: '1' },
			{ name: 'image.png', channelId: '2' },
			{ name: 'image.png', channelId: '1' },
		])
		assert.deepEqual(lines, [
			'• <#1> : 3 fichiers — image.png ×3',
			'• <#2> : 1 fichier — image.png',
		])
	})

	test('noms différents listés, au-delà de 4 coupés', () => {
		const lines = summarizeSpamAttachments(
			['a.png', 'b.png', 'c.pdf', 'd.png', 'e.png'].map((name) => ({ name, channelId: '1' })),
		)
		assert.deepEqual(lines, ['• <#1> : 5 fichiers — a.png, b.png, c.pdf, d.png, …'])
	})

	test('sans pièce jointe, aucune ligne', () => {
		assert.deepEqual(summarizeSpamAttachments([]), [])
	})
})
