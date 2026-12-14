const MINUTE_MS = 60 * 1000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const MONTH_MS = 30.4375 * DAY_MS

function pluralize(word: string, quantity: number, alwaysPlural = false): string {
	if (quantity === 0) {
		return ''
	}
	return `${quantity} ${word}${quantity > 1 && !alwaysPlural ? 's' : ''}`
}

/** Temps écoulé depuis une date, en français (ex. « 2 années 3 mois 5 jours »), pour l'âge d'un compte. */
export function formatElapsedTime(date: Date | number | string, now: number = Date.now()): string {
	const diff = now - new Date(date).getTime()

	const years = Math.floor(diff / (MONTH_MS * 12))
	const months = Math.floor((diff / MONTH_MS) % 12)
	const days = Math.floor(((diff / DAY_MS) % 365.25) % 30.4375)
	const hours = Math.floor((diff % DAY_MS) / HOUR_MS)
	const minutes = Math.floor((diff % HOUR_MS) / MINUTE_MS)

	const parts = [
		pluralize('année', years),
		pluralize('mois', months, true),
		pluralize('jour', days),
		pluralize('heure', hours),
		pluralize('minute', minutes),
	].filter(Boolean)

	return parts.length > 0 ? parts.join(' ') : "Il y a moins d'une minute"
}
