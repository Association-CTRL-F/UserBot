/** Résultat de la comparaison de deux messages : `reason` est le code de détection affiché aux modérateurs. */
export type SpamMatch = {
	readonly match: boolean
	readonly score: number
	readonly reason: string
}
