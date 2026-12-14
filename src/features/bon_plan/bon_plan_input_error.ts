import { UserError } from '../../core/errors/user_error.ts'

/** Saisie invalide pour une commande de bon-plan (lien, identifiant, message introuvable…). */
export class BonPlanInputError extends UserError {
	readonly code = 'E_BON_PLAN_INPUT'
}
