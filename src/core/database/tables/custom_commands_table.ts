import type { ColumnType, Generated } from 'kysely'

export type CustomCommandsTable = {
	/** BIGINT UNSIGNED : renvoyé en chaîne (bigNumberStrings). */
	id: Generated<string>
	guild_id: Generated<string>
	command_name: string
	/** TINYINT(1) : renvoyé en nombre (0 ou 1). */
	is_active: Generated<number>
	content: string
	button_label: string | null
	button_url: string | null
	created_by: string
	created_at: ColumnType<Date, Date | undefined, never>
	updated_by: string | null
	updated_at: Date | null
	/** BIGINT UNSIGNED : renvoyé en chaîne. Attention : SUM() renvoie un DECIMAL converti en nombre (précision perdue au-delà de 2^53). */
	use_count: Generated<string>
}
