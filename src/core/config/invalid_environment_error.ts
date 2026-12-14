import { UserError } from '../errors/user_error.ts'

export class InvalidEnvironmentError extends UserError {
	readonly code = 'E_INVALID_ENVIRONMENT'
}
