/** Champs modifiables d'une commande personnalisée (nom et alias en minuscules, validés). */
export type CustomCommandFields = {
	readonly name: string
	readonly aliases: readonly string[]
	readonly isActive: boolean
	readonly content: string
	readonly buttonLabel: string | null
	readonly buttonUrl: string | null
}
