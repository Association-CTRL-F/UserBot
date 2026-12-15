import type { ColumnType } from 'kysely'

export type GuildConfigTable = {
	guild_id: string
	/** Configuration complète modifiée par /setup (JSON sérialisé), prioritaire sur config.json. */
	config_json: string
	updated_by_user_id: string | null
	updated_at: ColumnType<Date, Date | undefined, Date>
}
