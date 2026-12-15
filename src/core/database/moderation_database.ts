import type { ColumnType, Generated } from 'kysely'

/**
 * ATTENTION : la base moderation est externe (partagée avec d'autres services), son schéma
 * n'est pas géré par ce dépôt. Types relevés le 2026-12-14 sur une copie de la base réelle
 * (MariaDB 10.4) : à revérifier si le service qui la gère change son schéma.
 */
export type BansLogsTable = {
	id: Generated<number>
	discord_id: string
	username: string
	avatar: string | null
	/** NULL pour les bans importés sans auteur (environ 1 500 lignes). */
	executor_id: string | null
	executor_username: string | null
	reason: string | null
	/** Secondes Unix (INT), NULL pour les bans importés sans date. */
	timestamp: number | null
}

export type WarningsLogsTable = {
	id: Generated<number>
	discord_id: string
	username: string
	avatar: string | null
	executor_id: string
	executor_username: string
	reason: string
	/** Preuve (lien d'image), NULL si absente. */
	preuve: string | null
	/** Secondes Unix stockées en texte (VARCHAR) : toujours écrire une chaîne de chiffres. */
	timestamp: ColumnType<string, string, string>
}

/** Seule la colonne discord_id est utilisée par le bot (lecture de l'historique d'un membre). */
export type DemandesLogsTable = {
	id: Generated<number>
	discord_id: string
}

export type ModerationDatabase = {
	bans_logs: BansLogsTable
	warnings_logs: WarningsLogsTable
	demandes_logs: DemandesLogsTable
}
