import { UserError } from '../../core/errors/user_error.ts'

export class InvalidSpamActionError extends UserError {
	readonly code = 'E_INVALID_SPAM_ACTION'
}
