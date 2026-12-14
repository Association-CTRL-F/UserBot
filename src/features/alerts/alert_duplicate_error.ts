import { UserError } from '../../core/errors/user_error.ts'

/** Le membre a déjà une alerte sur ce texte. */
export class AlertDuplicateError extends UserError {
	readonly code = 'E_ALERT_DUPLICATE'
}
