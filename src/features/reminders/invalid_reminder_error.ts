import { UserError } from '../../core/errors/user_error.ts'

/** Délai ou répétition d'un rappel invalide. */
export class InvalidReminderError extends UserError {
	readonly code = 'E_INVALID_REMINDER'
}
