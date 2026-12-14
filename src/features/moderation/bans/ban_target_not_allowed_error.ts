import { UserError } from '../../../core/errors/user_error.ts'

/** Le modérateur n'a pas le droit de bannir cette cible (hiérarchie, propriétaire, soi-même…). */
export class BanTargetNotAllowedError extends UserError {
	readonly code = 'E_BAN_TARGET_NOT_ALLOWED'
}
