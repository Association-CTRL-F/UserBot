export type MemberOutcome = {
	readonly label: string
	/** `null` quand l'opération a réussi. */
	readonly error: string | null
	/** Précision à ajouter à une réussite (ex. message privé non envoyé). */
	readonly note: string | null
}

/** Compte rendu de `/mute` et `/unmute` : réussites (avec notes) puis échecs. */
export function formatMuteSummary(heading: string, outcomes: readonly MemberOutcome[]): string {
	const successes = outcomes.filter((outcome) => outcome.error === null)
	const failures = outcomes.filter((outcome) => outcome.error !== null)
	const lines = [`${heading} : ${successes.length}`]
	for (const outcome of successes) {
		lines.push(outcome.note === null ? outcome.label : `${outcome.label} (${outcome.note})`)
	}
	if (failures.length > 0) {
		lines.push('', 'Échecs :')
		for (const outcome of failures) {
			lines.push(`${outcome.label} : ${outcome.error}`)
		}
	}
	return lines.join('\n').slice(0, 2000)
}
