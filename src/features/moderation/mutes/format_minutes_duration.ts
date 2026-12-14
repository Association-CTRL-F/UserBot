function pluralize(word: string, quantity: number): string {
	return `${quantity} ${word}${quantity > 1 ? 's' : ''}`
}

/** Durée en minutes lisible en français (ex. « 1 jour 2 heures 30 minutes »). */
export function formatMinutesDuration(totalMinutes: number): string {
	const minutesTotal = Math.max(0, Math.floor(totalMinutes))
	const days = Math.floor(minutesTotal / 1440)
	const hours = Math.floor((minutesTotal % 1440) / 60)
	const minutes = minutesTotal % 60
	const parts = [
		days > 0 ? pluralize('jour', days) : '',
		hours > 0 ? pluralize('heure', hours) : '',
		minutes > 0 ? pluralize('minute', minutes) : '',
	].filter((part) => part !== '')
	return parts.length > 0 ? parts.join(' ') : '0 minute'
}
