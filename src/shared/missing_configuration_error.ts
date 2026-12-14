import { UserError } from '../core/errors/user_error.ts'

/** Un salon ou un rôle nécessaire à l'action n'est pas configuré (ou introuvable sur le serveur). */
export class MissingConfigurationError extends UserError {
	readonly code = 'E_MISSING_CONFIGURATION'
}
