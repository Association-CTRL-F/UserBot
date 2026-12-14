import { UserError } from '../../core/errors/user_error.ts'

/** Les paramètres fournis à la commande sont invalides. */
export class ModerationInvalidInputError extends UserError {
	readonly code = 'E_MODERATION_INVALID_INPUT'
}
