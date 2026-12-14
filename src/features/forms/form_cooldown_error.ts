import { UserError } from '../../core/errors/user_error.ts'

/** Un formulaire vient déjà d'être envoyé à ce membre. */
export class FormCooldownError extends UserError {
	readonly code = 'E_FORM_COOLDOWN'
}
