const MINUTE_SECONDS = 60
const HOUR_SECONDS = 3600
const DAY_SECONDS = 86_400

function pluralize(word: string, quantity: number): string {
	return `${quantity} ${word}${quantity > 1 ? 's' : ''}`
}

/** Durée lisible en français (ex. « 1 heure 30 minutes ») à partir d'un nombre de secondes. */
export function formatSecondsDuration(totalSeconds: number): string {
	const safeSeconds = Math.max(0, Math.floor(totalSeconds))
	const parts: string[] = []
	const days = Math.floor(safeSeconds / DAY_SECONDS)
	const hours = Math.floor((safeSeconds % DAY_SECONDS) / HOUR_SECONDS)
	const minutes = Math.floor((safeSeconds % HOUR_SECONDS) / MINUTE_SECONDS)
	const seconds = safeSeconds % MINUTE_SECONDS
	if (days > 0) {
		parts.push(pluralize('jour', days))
	}
	if (hours > 0) {
		parts.push(pluralize('heure', hours))
	}
	if (minutes > 0) {
		parts.push(pluralize('minute', minutes))
	}
	if (seconds > 0) {
		parts.push(pluralize('seconde', seconds))
	}
	return parts.join(' ')
}
