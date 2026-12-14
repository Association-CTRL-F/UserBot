import type { ColumnType, Generated } from 'kysely'

export type TemporaryVoiceChannelsTable = {
	id: Generated<string>
	guild_id: Generated<string>
	channel_id: string
	owner_user_id: string | null
	paired_text_channel_id: string | null
	created_at: ColumnType<Date, Date | undefined, never>
}
