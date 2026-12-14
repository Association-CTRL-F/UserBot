const SNOWFLAKE = /^\d{17,20}$/

/** Identifiant de message Discord (17 à 20 chiffres) ; `null` s'il est invalide. */
export function parseBonPlanMessageId(input: string): string | null {
	const trimmed = input.trim()
	return SNOWFLAKE.test(trimmed) ? trimmed : null
}
