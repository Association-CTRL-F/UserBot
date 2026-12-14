import { UserError } from '../../../core/errors/user_error.ts'
import type { Logger } from '../../../core/logger/logger.ts'

/** Message d'échec pour un membre d'un lot : les erreurs attendues sont détaillées, les autres journalisées. */
export function describeMemberError(error: unknown, logger: Logger, memberId: string): string {
	if (error instanceof UserError) {
		return error.message
	}
	logger.error({ error, memberId }, 'Échec inattendu lors du traitement d’un membre')
	return 'erreur inattendue (voir les logs du bot)'
}
