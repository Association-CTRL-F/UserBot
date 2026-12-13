import type { ColumnType, Generated } from 'kysely'

export type JoinBanPromptStatus = 'watching' | 'confirming' | 'done' | 'expired'

export type JoinBanPromptsTable = {
	message_id: string
	guild_id: string
	channel_id: string
	user_id: string
	status: Generated<JoinBanPromptStatus>
	selected_emoji: string | null
	moderator_user_id: string | null
	expires_at: Date
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: ColumnType<Date, Date | undefined, never>
}
