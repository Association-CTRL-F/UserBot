/**
 * ATTENTION : la base urls_api est externe (partagée avec d'autres services), son schéma n'est
 * pas géré par ce dépôt. Les types ci-dessous sont déduits de l'usage qu'en faisait l'ancien
 * bot (legacy/src) et peuvent différer de la réalité : à vérifier sur la base réelle.
 */
export type KeysTable = {
	discord_id: string
	/** Clé d'API envoyée dans l'en-tête Authorization. */
	key: string
	/** JSON sérialisé : tableau de permissions (ex. `["CREATE_URL"]`), NULL toléré. */
	permissions: string | null
}

export type UrlsApiDatabase = {
	keys: KeysTable
}
