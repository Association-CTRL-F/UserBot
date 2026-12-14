import { UserError } from '../../../core/errors/user_error.ts'

/** Un modérateur tente de modifier l'avertissement d'un autre. */
export class WarningNotOwnedError extends UserError {
	readonly code = 'E_WARNING_NOT_OWNED'
}
