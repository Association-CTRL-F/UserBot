import { UserError } from '../../core/errors/user_error.ts'

/** Le salon ou le message du giveaway est introuvable (supprimé, ou inaccessible au bot). */
export class GiveawayUnavailableError extends UserError {
	readonly code = 'E_GIVEAWAY_UNAVAILABLE'
}
