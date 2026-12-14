import { UserError } from '../../core/errors/user_error.ts'

export class UnknownSettingError extends UserError {
	readonly code = 'E_UNKNOWN_SETTING'
}
