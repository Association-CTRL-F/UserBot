import type { ColumnType } from 'kysely'

export type MessageReportSource = 'reaction' | 'context_menu'

export type MessageReportReportersTable = {
	/** BIGINT UNSIGNED : renvoyé en chaîne. */
	report_id: string
	reporter_user_id: string
	source: MessageReportSource
	created_at: ColumnType<Date, Date | undefined, never>
}
