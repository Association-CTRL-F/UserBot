import { UserError } from '../../../core/errors/user_error.ts'

/** Discord a refusé ou échoué le bannissement ; `cause` contient l'erreur d'origine. */
export class BanFailedError extends UserError {
	readonly code = 'E_BAN_FAILED'
}
