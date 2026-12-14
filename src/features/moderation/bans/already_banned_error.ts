import { UserError } from '../../../core/errors/user_error.ts'

/** L'utilisateur est déjà banni du serveur. */
export class AlreadyBannedError extends UserError {
	readonly code = 'E_ALREADY_BANNED'
}
