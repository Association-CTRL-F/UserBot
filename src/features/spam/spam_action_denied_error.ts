import { UserError } from '../../core/errors/user_error.ts'

export class SpamActionDeniedError extends UserError {
	readonly code = 'E_SPAM_ACTION_DENIED'
}
