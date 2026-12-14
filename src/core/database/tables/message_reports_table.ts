import type { ColumnType, Generated } from 'kysely'

export type MessageReportStatus = 'open' | 'deleted' | 'closed'

export type MessageReportsTable = {
	id: Generated<string>
	guild_id: string
	message_id: string
	channel_id: string
	author_user_id: string
	report_message_id: string | null
	status: Generated<MessageReportStatus>
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
