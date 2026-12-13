import type { Generated } from 'kysely'

/**
 * ATTENTION : la base moderation est externe (partagée avec d'autres services), son schéma
 * n'est pas géré par ce dépôt. Les types ci-dessous sont déduits de l'usage qu'en faisait
 * l'ancien bot (legacy/src) et peuvent différer de la réalité : à vérifier sur la base réelle.
 * `timestamp` est un horodatage Unix en secondes ; son type SQL exact est supposé entier.
 */
export type BansLogsTable = {
	discord_id: string
	username: string | null
	avatar: string | null
	/** NULL pour les bans importés depuis un fichier. */
	executor_id: string | null
	executor_username: string | null
	reason: string | null
	/** Secondes Unix, NULL pour les bans importés. */
	timestamp: number | null
}

export type WarningsLogsTable = {
	id: Generated<number>
	discord_id: string
	username: string | null
	avatar: string | null
	executor_id: string | null
	executor_username: string | null
	reason: string | null
	/** Preuve (lien d'image), NULL si absente. */
	preuve: string | null
	/** Secondes Unix. */
	timestamp: number | null
}

/** Seule la colonne discord_id est utilisée par le bot (lecture de l'historique d'un membre). */
export type DemandesLogsTable = {
	discord_id: string
}

export type ModerationDatabase = {
	bans_logs: BansLogsTable
	warnings_logs: WarningsLogsTable
	demandes_logs: DemandesLogsTable
}
