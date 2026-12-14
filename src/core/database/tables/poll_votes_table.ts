import type { ColumnType, Generated } from 'kysely'

export type PollChoice = 'yes' | 'wait' | 'no'

export type PollVotesTable = {
	id: Generated<string>
	guild_id: Generated<string>
	message_id: string
	user_id: string
	choice: PollChoice
	created_at: ColumnType<Date, Date | undefined, never>
	updated_at: Date | null
}
