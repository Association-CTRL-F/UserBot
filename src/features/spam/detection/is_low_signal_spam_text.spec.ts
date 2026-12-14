import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { isLowSignalSpamText } from './is_low_signal_spam_text.ts'

describe('isLowSignalSpamText', () => {
	test('un texte vide ou très court est faible', () => {
		assert.equal(isLowSignalSpamText(''), true)
		assert.equal(isLowSignalSpamText('   '), true)
		assert.equal(isLowSignalSpamText('lol'), true)
		assert.equal(isLowSignalSpamText('regarde ça mdr'), true)
	})

	test('un texte fait de marqueurs et de mots aléatoires est faible', () => {
		const text = '<url> <mention> <invite> x8k2j4h1 p9w3z7q5 zz9aa3bb2 <channel> <role>'
		assert.equal(isLowSignalSpamText(text), true)
	})

	test('une vraie phrase n’est pas faible', () => {
		const text = 'Voici la capture de mon problème de pilote graphique sous Windows 11'
		assert.equal(isLowSignalSpamText(text), false)
	})
})
