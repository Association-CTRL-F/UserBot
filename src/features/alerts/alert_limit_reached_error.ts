import { UserError } from '../../core/errors/user_error.ts'

/** Le membre a atteint le nombre maximal d'alertes. */
export class AlertLimitReachedError extends UserError {
	readonly code = 'E_ALERT_LIMIT_REACHED'
}
