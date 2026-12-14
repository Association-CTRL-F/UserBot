import { UserError } from '../../core/errors/user_error.ts'

/** La création du salon No-mic a échoué (détail journalisé, jamais affiché). */
export class NoMicCreationError extends UserError {
	readonly code = 'E_NO_MIC_CREATION'
}
