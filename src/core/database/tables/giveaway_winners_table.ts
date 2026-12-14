import type { ColumnType } from 'kysely'

export type GiveawayWinnersTable = {
	/** BIGINT UNSIGNED : renvoyé en chaîne. */
	giveaway_id: string
	user_id: string
	position: number
	selected_at: ColumnType<Date, Date | undefined, never>
}
