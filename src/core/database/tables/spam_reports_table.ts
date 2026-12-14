import type { ColumnType, Generated } from 'kysely'

export type SpamReportsTable = {
	id: Generated<string>
	report_id: string
	guild_id: string
	user_id: string
	report_message_id: string | null
	sanction_type: Generated<string>
	status: Generated<string>
	/** DECIMAL(6,3) : renvoyé en nombre (decimalNumbers). */
	score: number | null
	/** JSON sérialisé (colonne longtext), à valider avec Zod. */
	explanation: string | null
	created_at: ColumnType<Date, Date | undefined, never>
	handled_by: string | null
	handled_at: Date | null
}
