import { UserError } from '../../core/errors/user_error.ts'

/** La commande personnalisée demandée n'existe pas (ou plus). */
export class CustomCommandNotFoundError extends UserError {
	readonly code = 'E_CUSTOM_COMMAND_NOT_FOUND'
}
