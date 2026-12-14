import { UserError } from '../../core/errors/user_error.ts'

/** Le membre n'accepte pas les messages privés du bot. */
export class FormDmBlockedError extends UserError {
	readonly code = 'E_FORM_DM_BLOCKED'
}
