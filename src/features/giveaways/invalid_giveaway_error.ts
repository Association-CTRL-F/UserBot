import { UserError } from '../../core/errors/user_error.ts'

/** Durée de giveaway invalide. */
export class InvalidGiveawayError extends UserError {
	readonly code = 'E_INVALID_GIVEAWAY'
}
