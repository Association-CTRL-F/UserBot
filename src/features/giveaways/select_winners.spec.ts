import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { selectWinners } from './select_winners.ts'

const first = (): number => 0

describe('selectWinners', () => {
	test('tire le nombre demandé de gagnants distincts', () => {
		const winners = selectWinners(['a', 'b', 'c', 'd', 'e'], [], 3)
		assert.equal(winners.length, 3)
		assert.equal(new Set(winners).size, 3)
	})

	test('ne tire jamais un participant exclu', () => {
		assert.deepEqual(selectWinners(['a', 'b', 'c'], ['a', 'c'], 3, first), ['b'])
	})

	test('rend tous les candidats s’il y en a moins que demandé', () => {
		assert.deepEqual([...selectWinners(['a', 'b'], [], 5)].sort(), ['a', 'b'])
	})

	test('ne tire personne sans candidat éligible', () => {
		assert.deepEqual(selectWinners([], [], 2), [])
		assert.deepEqual(selectWinners(['a'], ['a'], 2), [])
	})

	test('dédoublonne les candidats', () => {
		assert.deepEqual([...selectWinners(['a', 'a', 'a'], [], 3)], ['a'])
	})

	test('suit le générateur fourni et ne perd aucun candidat', () => {
		const picks = [2, 0, 0]
		let call = 0
		const winners = selectWinners(['a', 'b', 'c'], [], 3, () => picks[call++] ?? 0)
		assert.deepEqual(winners, ['c', 'a', 'b'])
	})

	test('tire de façon uniforme avec le générateur cryptographique', () => {
		const tally = new Map<string, number>()
		for (let round = 0; round < 3000; round += 1) {
			const [winner] = selectWinners(['a', 'b', 'c'], [], 1)
			assert.ok(winner !== undefined)
			tally.set(winner, (tally.get(winner) ?? 0) + 1)
		}
		for (const id of ['a', 'b', 'c']) {
			const hits = tally.get(id) ?? 0
			assert.ok(hits > 800 && hits < 1200, `${id} : ${hits}`)
		}
	})
})
