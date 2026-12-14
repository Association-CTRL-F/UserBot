import { UserError } from '../../core/errors/user_error.ts'

/** Le membre ciblé n'est pas (ou plus) sur le serveur. */
export class FormMemberNotFoundError extends UserError {
	readonly code = 'E_FORM_MEMBER_NOT_FOUND'
}
