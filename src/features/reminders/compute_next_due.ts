/**
 * Prochaine échéance d'un rappel récurrent : `dueAt` + k × période (k ≥ 1), la première
 * strictement après `now`. Les échéances manquées pendant une panne sont sautées, sans dérive.
 */
export function computeNextDue(dueAt: Date, recurrenceSeconds: number, now: Date): Date {
	const periodMs = recurrenceSeconds * 1000
	const elapsedMs = now.getTime() - dueAt.getTime()
	const periods = Math.max(1, Math.floor(elapsedMs / periodMs) + 1)
	return new Date(dueAt.getTime() + periods * periodMs)
}
