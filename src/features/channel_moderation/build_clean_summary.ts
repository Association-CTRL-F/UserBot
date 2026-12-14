const MAX_AGE_DAYS = 14

function plural(quantity: number, singular: string, pluralForm: string): string {
	return quantity > 1 ? pluralForm : singular
}

/** Phrase de bilan de /clean, avec le nombre de messages trop anciens pour être supprimés en masse. */
export function buildCleanSummary(deletedCount: number, tooOldCount: number): string {
	const lines: string[] = []
	if (deletedCount === 0) {
		lines.push('Aucun message supprimé 😕')
	} else {
		lines.push(
			`${deletedCount} ${plural(deletedCount, 'message supprimé', 'messages supprimés')} 👌`,
		)
	}
	if (tooOldCount > 0) {
		lines.push(
			`${tooOldCount} ${plural(tooOldCount, 'message datant', 'messages datant')} de plus de ${MAX_AGE_DAYS} jours ${plural(tooOldCount, "n'a", "n'ont")} pas pu être supprimé${tooOldCount > 1 ? 's' : ''}.`,
		)
	}
	return lines.join('\n')
}
