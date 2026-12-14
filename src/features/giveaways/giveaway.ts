import type { GiveawayStatus } from '../../core/database/tables/giveaways_table.ts'

export type Giveaway = {
	readonly id: string
	readonly guildId: string
	readonly prize: string
	readonly winnerCount: number
	readonly channelId: string
	readonly durationMs: number
	readonly hostUserId: string
	readonly messageId: string | null
	/** Participants écartés du tirage : exclusions initiales et gagnants déjà tirés. */
	readonly excludedUserIds: readonly string[]
	readonly status: GiveawayStatus
	readonly endsAt: Date | null
}
