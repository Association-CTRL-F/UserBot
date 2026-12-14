import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeSpamReasons } from './describe_spam_reasons.ts'

describe('describeSpamReasons', () => {
	test('traduit les codes connus, dans l’ordre', () => {
		assert.equal(
			describeSpamReasons(['multi_image_album_random_text', 'exact_text']),
			"série d'albums d'images, texte aléatoire ; texte identique",
		)
	})

	test('affiche tel quel un code inconnu', () => {
		assert.equal(describeSpamReasons(['nouvelle_regle']), 'nouvelle_regle')
	})

	test('sans code, reste générique', () => {
		assert.equal(describeSpamReasons([]), 'similarité')
	})
})
