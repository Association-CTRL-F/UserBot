import { UserError } from '../../core/errors/user_error.ts'

/** Le menu de rôles staff n'est plus valide (expiré ou bot redémarré). */
export class StaffMenuExpiredError extends UserError {
	readonly code = 'E_STAFF_MENU_EXPIRED'
}
