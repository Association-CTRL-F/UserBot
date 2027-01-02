import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { spamDecisionImageName } from './spam_decision_image_name.ts'

describe('spamDecisionImageName', () => {
	test("garde l'extension de l'image, sans les paramètres de l'adresse", () => {
		const base = 'https://cdn.discordapp.com/attachments/1/2'
		assert.equal(
			spamDecisionImageName(`${base}/spam-1.webp?ex=a&is=b.c`, 1),
			'spam-decision-1.webp',
		)
		assert.equal(spamDecisionImageName(`${base}/spam-2.JPG?ex=a`, 2), 'spam-decision-2.jpg')
	})

	test('retombe sur .png sans extension exploitable', () => {
		assert.equal(spamDecisionImageName('https://example.com/image', 1), 'spam-decision-1.png')
		assert.equal(spamDecisionImageName('pas une adresse', 3), 'spam-decision-3.png')
	})
})
