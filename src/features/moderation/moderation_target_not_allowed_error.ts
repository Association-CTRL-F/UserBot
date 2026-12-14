import { UserError } from '../../core/errors/user_error.ts'

/** Le modérateur n'a pas le droit d'agir sur cette cible (hiérarchie, propriétaire, soi-même…). */
export class ModerationTargetNotAllowedError extends UserError {
	readonly code = 'E_MODERATION_TARGET_NOT_ALLOWED'
}
