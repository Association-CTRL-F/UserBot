import { UserError } from '../../../core/errors/user_error.ts'

/** L'utilisateur n'est pas banni du serveur. */
export class NotBannedError extends UserError {
	readonly code = 'E_NOT_BANNED'
}
