const SECOND_MS = 1000
const MINUTE_MS = 60 * SECOND_MS
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS

/**
 * Durée lisible en français (`1 h 30 min`, `2 jours`, `45 s`). Les millisecondes ne sont
 * affichées que pour une durée inférieure à une seconde ; une durée nulle ou négative donne `0 s`.
 */
export function formatDuration(durationMs: number): string {
	const total = Math.max(0, Math.round(durationMs))
	if (total === 0) {
		return '0 s'
	}
	if (total < SECOND_MS) {
		return `${total} ms`
	}

	const days = Math.floor(total / DAY_MS)
	const hours = Math.floor((total % DAY_MS) / HOUR_MS)
	const minutes = Math.floor((total % HOUR_MS) / MINUTE_MS)
	const seconds = Math.floor((total % MINUTE_MS) / SECOND_MS)

	return [
		days > 0 ? `${days} ${days > 1 ? 'jours' : 'jour'}` : '',
		hours > 0 ? `${hours} h` : '',
		minutes > 0 ? `${minutes} min` : '',
		seconds > 0 ? `${seconds} s` : '',
	]
		.filter((part) => part !== '')
		.join(' ')
}
