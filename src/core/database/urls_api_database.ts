/**
 * ATTENTION : la base urls_api est externe (partagée avec d'autres services), son schéma n'est
 * pas géré par ce dépôt. Types relevés le 2026-12-14 sur une copie de la base réelle.
 */
export type KeysTable = {
	discord_id: string
	/** Clé d'API envoyée dans l'en-tête Authorization (unique). */
	key: string
	/** JSON sérialisé (TEXT NOT NULL) : tableau de permissions, ex. `["CREATE_URL"]`. */
	permissions: string
}

export type UrlsApiDatabase = {
	keys: KeysTable
}
