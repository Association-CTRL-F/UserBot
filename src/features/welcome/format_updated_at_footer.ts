/** « Mis à jour le 20 août 2024 » d'après la date la plus récente ; `null` s'il n'y a aucune date. */
export function formatUpdatedAtFooter(
	dates: readonly (Date | null)[],
	timeZone: string,
): string | null {
	const times = dates.flatMap((date) => (date === null ? [] : [date.getTime()]))
	if (times.length === 0) {
		return null
	}
	const formatted = new Intl.DateTimeFormat('fr-FR', {
		dateStyle: 'long',
		timeZone,
	}).format(new Date(Math.max(...times)))
	return `Mis à jour le ${formatted}`
}
