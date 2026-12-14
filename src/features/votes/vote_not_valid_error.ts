import { UserError } from '../../core/errors/user_error.ts'

/** Le message visé n'est pas un vote du bot, ou le choix demandé est inconnu. */
export class VoteNotValidError extends UserError {
	readonly code = 'E_VOTE_NOT_VALID'
}
