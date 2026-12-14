import { UserError } from '../../core/errors/user_error.ts'

/** Le texte saisi pour l'alerte est invalide. */
export class InvalidAlertError extends UserError {
	readonly code = 'E_INVALID_ALERT'
}
