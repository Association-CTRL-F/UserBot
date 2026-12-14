import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { describeShifumiEnd } from './describe_shifumi_end.ts'

const players = { challenger: '<@1>', opponent: '<@2>' }

describe('describeShifumiEnd', () => {
	test('un joueur qui n’a rien choisi', () => {
		assert.match(
			describeShifumiEnd({ ...players, challengerChoice: null, opponentChoice: 'pierre' }),
			/<@1> n'a rien choisi/,
		)
		assert.match(
			describeShifumiEnd({ ...players, challengerChoice: 'pierre', opponentChoice: null }),
			/<@2> n'a rien choisi/,
		)
	})

	test('égalité', () => {
		assert.match(
			describeShifumiEnd({
				...players,
				challengerChoice: 'feuille',
				opponentChoice: 'feuille',
			}),
			/même symbole \(feuille\)/,
		)
	})

	test('le vainqueur est cité en premier avec son choix', () => {
		assert.equal(
			describeShifumiEnd({
				...players,
				challengerChoice: 'pierre',
				opponentChoice: 'ciseaux',
			}),
			'<@1> a gagné le shifumi contre <@2> !\n\n➡️ **pierre** vs **ciseaux**',
		)
		assert.equal(
			describeShifumiEnd({
				...players,
				challengerChoice: 'pierre',
				opponentChoice: 'feuille',
			}),
			'<@2> a gagné le shifumi contre <@1> !\n\n➡️ **feuille** vs **pierre**',
		)
	})
})
