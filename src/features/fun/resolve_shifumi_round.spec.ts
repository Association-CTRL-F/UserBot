import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { SHIFUMI_CHOICES } from './shifumi_choice.ts'
import { parseShifumiChoice } from './parse_shifumi_choice.ts'
import { resolveShifumiRound } from './resolve_shifumi_round.ts'

describe('resolveShifumiRound', () => {
	test('pierre bat ciseaux, ciseaux bat feuille, feuille bat pierre', () => {
		assert.equal(resolveShifumiRound('pierre', 'ciseaux'), 'first')
		assert.equal(resolveShifumiRound('ciseaux', 'feuille'), 'first')
		assert.equal(resolveShifumiRound('feuille', 'pierre'), 'first')
		assert.equal(resolveShifumiRound('ciseaux', 'pierre'), 'second')
		assert.equal(resolveShifumiRound('feuille', 'ciseaux'), 'second')
		assert.equal(resolveShifumiRound('pierre', 'feuille'), 'second')
	})

	test('deux choix identiques donnent une égalité', () => {
		for (const choice of SHIFUMI_CHOICES) {
			assert.equal(resolveShifumiRound(choice, choice), 'draw')
		}
	})
})

describe('parseShifumiChoice', () => {
	test('reconnaît les trois choix et refuse le reste', () => {
		assert.equal(parseShifumiChoice('feuille'), 'feuille')
		assert.equal(parseShifumiChoice('puits'), null)
		assert.equal(parseShifumiChoice(undefined), null)
	})
})
