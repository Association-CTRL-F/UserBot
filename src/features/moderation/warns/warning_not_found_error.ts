import { UserError } from '../../../core/errors/user_error.ts'

/** L'avertissement demandé (ou l'historique du membre) n'existe pas. */
export class WarningNotFoundError extends UserError {
	readonly code = 'E_WARNING_NOT_FOUND'
}
