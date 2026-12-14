import { randomInt } from 'node:crypto'

/**
 * Tire `count` gagnants distincts, uniformément, parmi les candidats qui ne sont pas exclus.
 * `pick(max)` renvoie un entier dans [0, max) ; il est injectable pour les tests.
 */
export function selectWinners(
	candidateIds: readonly string[],
	excludedIds: readonly string[],
	count: number,
	pick: (max: number) => number = (max) => randomInt(max),
): readonly string[] {
	const excluded = new Set(excludedIds)
	const pool = [...new Set(candidateIds)].filter((id) => !excluded.has(id))
	const winners: string[] = []
	while (winners.length < count && pool.length > 0) {
		const index = pick(pool.length)
		const winner = pool[index]
		const last = pool.pop()
		if (winner === undefined || last === undefined) {
			break
		}
		winners.push(winner)
		if (index < pool.length) {
			pool[index] = last
		}
	}
	return winners
}
