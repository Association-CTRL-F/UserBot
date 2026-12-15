/**
 * Champs saisis dans le formulaire d'une commande personnalisée (nom et alias en minuscules,
 * validés). L'activation se gère à part, avec `/commands-admin enable` et `disable`.
 */
export type CustomCommandFields = {
	readonly name: string
	readonly aliases: readonly string[]
	readonly content: string
	readonly buttonLabel: string | null
	readonly buttonUrl: string | null
}
