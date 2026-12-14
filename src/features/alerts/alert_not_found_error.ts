import { UserError } from '../../core/errors/user_error.ts'

/** L'alerte demandée n'existe pas ou n'appartient pas au membre. */
export class AlertNotFoundError extends UserError {
	readonly code = 'E_ALERT_NOT_FOUND'
}
