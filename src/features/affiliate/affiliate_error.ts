import { UserError } from '../../core/errors/user_error.ts'

/** Échec de la création d'un lien affilié (accès refusé, saisie invalide, API en erreur…). */
export class AffiliateError extends UserError {
	readonly code = 'E_AFFILIATE'
}
