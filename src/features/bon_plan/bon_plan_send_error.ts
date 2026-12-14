import { UserError } from '../../core/errors/user_error.ts'

/** L'envoi du bon-plan dans le salon a échoué (détail journalisé, jamais affiché). */
export class BonPlanSendError extends UserError {
	readonly code = 'E_BON_PLAN_SEND'
}
