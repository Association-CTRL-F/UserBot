import { UserError } from '../../core/errors/user_error.ts'

/** Le rappel demandé n'existe pas, appartient à quelqu'un d'autre ou n'est plus modifiable. */
export class ReminderNotFoundError extends UserError {
	readonly code = 'E_REMINDER_NOT_FOUND'
}
