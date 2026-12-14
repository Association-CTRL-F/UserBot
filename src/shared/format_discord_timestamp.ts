/** Formate une date en horodatage Discord (`<t:secondes>`), ou relatif (`<t:secondes:R>`). */
export function formatDiscordTimestamp(date: Date | number | string, relative = false): string {
	const seconds = Math.round(new Date(date).getTime() / 1000)
	return relative ? `<t:${seconds}:R>` : `<t:${seconds}>`
}
