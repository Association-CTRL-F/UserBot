const MAX_FRESH_ENTRY_AGE_MS = 10_000

type DeleteAttributionInput = {
	/** Date de création de l'entrée d'audit : elle ne bouge pas quand Discord agrège. */
	readonly createdTimestamp: number
	/** Nombre de suppressions regroupées dans l'entrée (`extra.count`). */
	readonly count: number
	readonly now: number
	/** Suppressions de cette entrée déjà attribuées ; `undefined` si jamais vue. */
	readonly attributedCount: number | undefined
}

export type DeleteAttribution = {
	/** Cette suppression correspond à l'entrée. */
	readonly matched: boolean
	/** Nouveau nombre de suppressions attribuées à mémoriser pour l'entrée. */
	readonly attributedCount: number
}

/**
 * Discord regroupe les suppressions répétées (même auteur, même salon, même modérateur) dans une
 * seule entrée dont le compteur monte alors que la date reste l'ancienne. Une entrée jamais vue
 * correspond si elle est récente ; une entrée déjà vue correspond tant que son compteur dépasse
 * le nombre de suppressions déjà attribuées. Une entrée ancienne jamais vue sert de base.
 */
export function decideDeleteAttribution(
	input: Readonly<DeleteAttributionInput>,
): DeleteAttribution {
	const { attributedCount } = input
	if (attributedCount === undefined) {
		const fresh = input.now - input.createdTimestamp < MAX_FRESH_ENTRY_AGE_MS
		return fresh
			? { matched: true, attributedCount: 1 }
			: { matched: false, attributedCount: input.count }
	}
	if (input.count > attributedCount) {
		return { matched: true, attributedCount: attributedCount + 1 }
	}
	return { matched: false, attributedCount }
}
