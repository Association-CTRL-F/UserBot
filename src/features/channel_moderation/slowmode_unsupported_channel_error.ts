import { UserError } from '../../core/errors/user_error.ts'

/** Le salon courant ne gère pas le mode lent. */
export class SlowmodeUnsupportedChannelError extends UserError {
	readonly code = 'E_SLOWMODE_UNSUPPORTED_CHANNEL'
}
