import { UserError } from '../../core/errors/user_error.ts'

/** La clé ou le contenu d'un modèle de message est invalide. */
export class InvalidTemplateError extends UserError {
	readonly code = 'E_INVALID_TEMPLATE'
}
