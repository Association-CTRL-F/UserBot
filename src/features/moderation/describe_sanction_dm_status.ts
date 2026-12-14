import type { SanctionDmStatus } from './send_sanction_dm.ts'

/** Phrase à ajouter au compte rendu quand le message privé n'a pas pu être envoyé. */
export function describeSanctionDmStatus(status: SanctionDmStatus): string {
	switch (status) {
		case 'blocked':
			return "ℹ️ Le message privé n'a pas été envoyé car l'utilisateur les a bloqués"
		case 'failed':
			return "ℹ️ Le message privé n'a pas pu être envoyé à cause d'une erreur inconnue"
		case 'sent':
			return ''
	}
}
