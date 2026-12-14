import { UserError } from '../../core/errors/user_error.ts'

/** L'utilisateur ou le message visé est introuvable. */
export class ModerationTargetNotFoundError extends UserError {
	readonly code = 'E_MODERATION_TARGET_NOT_FOUND'
}
