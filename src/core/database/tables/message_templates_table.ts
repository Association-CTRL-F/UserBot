import type { ColumnType, Generated } from 'kysely'

export type MessageTemplatesTable = {
	id: Generated<string>
	/** '0' pour les modèles globaux par défaut. */
	guild_id: Generated<string>
	template_key: string
	content: string
	updated_by: string | null
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
