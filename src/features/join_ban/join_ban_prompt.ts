import type { JoinBanPromptStatus } from '../../core/database/tables/join_ban_prompts_table.ts'

/** Proposition de bannissement par réaction attachée à un log d'arrivée. */
export type JoinBanPrompt = {
	readonly messageId: string
	readonly guildId: string
	readonly channelId: string
	readonly userId: string
	readonly status: JoinBanPromptStatus
	readonly selectedEmoji: string | null
	readonly moderatorUserId: string | null
	/** Fin de la phase en cours : 12 h d'attente, puis 5 min de confirmation. */
	readonly expiresAt: Date
}
