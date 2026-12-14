import { UserError } from '../../core/errors/user_error.ts'

/** Les champs saisis pour une commande personnalisée sont invalides. */
export class InvalidCustomCommandError extends UserError {
	readonly code = 'E_INVALID_CUSTOM_COMMAND'
}
