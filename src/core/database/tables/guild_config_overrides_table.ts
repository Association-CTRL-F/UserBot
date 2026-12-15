import type { ColumnType } from 'kysely'

export type GuildConfigOverridesTable = {
	guild_id: string
	/** Clé pointée de la configuration, par exemple `guild.channels.REPORT_CHANNEL_ID`. */
	setting_key: string
	/** Valeur JSON sérialisée (colonne longtext), validée par le schéma de configuration. */
	value_json: string
	updated_by_user_id: string | null
	updated_at: ColumnType<Date, Date | undefined, Date>
}
