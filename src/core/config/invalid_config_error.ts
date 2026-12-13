import { UserError } from '../errors/user_error.ts'

export class InvalidConfigError extends UserError {
	readonly code = 'E_INVALID_CONFIG'
}
