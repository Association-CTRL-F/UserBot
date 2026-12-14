import type { BanDmStatus } from '../moderation/bans/send_ban_dm.ts'

/** Réaction posée sur le log d'arrivée selon le sort du message privé de bannissement. */
export function describeJoinBanDmReaction(status: BanDmStatus): string | null {
	switch (status) {
		case 'sent':
			return '📩'
		case 'blocked':
			return '⛔'
		case 'failed':
		case 'member_not_found':
			return '⚠️'
		case 'not_requested':
			return null
	}
}
