import type { BanDmStatus } from './send_ban_dm.ts'

/** Phrase à ajouter au compte rendu d'un ban quand le message privé n'a pas pu être envoyé. */
export function describeBanDmStatus(status: BanDmStatus): string {
	switch (status) {
		case 'member_not_found':
			return "\n\nℹ️ Le message privé n'a pas pu être envoyé car le membre est introuvable"
		case 'blocked':
			return "\n\nℹ️ Le message privé n'a pas été envoyé car l'utilisateur les a bloqués"
		case 'failed':
			return "\n\nℹ️ Le message privé n'a pas pu être envoyé à cause d'une erreur inconnue"
		case 'sent':
		case 'not_requested':
			return ''
	}
}
