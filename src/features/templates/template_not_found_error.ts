import { UserError } from '../../core/errors/user_error.ts'

/** Le modèle de message demandé n'existe pas (ou est vide). */
export class TemplateNotFoundError extends UserError {
	readonly code = 'E_TEMPLATE_NOT_FOUND'
}
