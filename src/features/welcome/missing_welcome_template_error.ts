import { UserError } from '../../core/errors/user_error.ts'

/** Un modèle de texte d'accueil est absent de la base. */
export class MissingWelcomeTemplateError extends UserError {
	readonly code = 'E_WELCOME_TEMPLATE_MISSING'
}
