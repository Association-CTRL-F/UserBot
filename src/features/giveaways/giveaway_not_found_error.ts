import { UserError } from '../../core/errors/user_error.ts'

/** Le giveaway demandé n'existe pas (ou n'est plus dans l'état attendu pour cette action). */
export class GiveawayNotFoundError extends UserError {
	readonly code = 'E_GIVEAWAY_NOT_FOUND'
}
