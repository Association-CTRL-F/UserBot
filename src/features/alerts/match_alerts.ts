import { escapeRegex } from '../../shared/escape_regex.ts'

/** Retire les accents : « é » devient « e ». */
function stripAccents(text: string): string {
	return text.normalize('NFD').replace(/\p{M}/gu, '')
}

/**
 * Alertes dont le texte apparaît dans le message comme mot entier, sans tenir compte de la casse
 * ni des accents. Un mot est délimité par le début/la fin du texte ou par un caractère qui n'est
 * ni lettre, ni chiffre, ni `_`.
 */
export function matchAlerts<TAlert extends { readonly triggerText: string }>(
	content: string,
	alerts: readonly TAlert[],
): TAlert[] {
	const haystack = stripAccents(content)
	return alerts.filter((alert) => {
		const needle = stripAccents(alert.triggerText)
		if (needle.trim() === '') {
			return false
		}
		const pattern = new RegExp(
			`(?:^|[^\\p{L}\\p{N}_])${escapeRegex(needle)}(?=$|[^\\p{L}\\p{N}_])`,
			'iu',
		)
		return pattern.test(haystack)
	})
}
