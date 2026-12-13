import type { ColumnType, Generated } from 'kysely'

export type CustomCommandTriggersTable = {
	id: Generated<string>
	guild_id: string
	/** BIGINT UNSIGNED : renvoyé en chaîne. */
	command_id: string
	/** Toujours en minuscules. */
	trigger_name: string
	/** TINYINT(1) : 1 pour le nom de la commande, 0 pour un alias. */
	is_primary: Generated<number>
	created_at: ColumnType<Date, Date | undefined, never>
}
