import { UserError } from '../core/errors/user_error.ts'

/** L'action demandée est refusée à l'utilisateur (cible invalide, déjà traitée, hiérarchie…). */
export class ActionNotAllowedError extends UserError {
	readonly code = 'E_ACTION_NOT_ALLOWED'
}
