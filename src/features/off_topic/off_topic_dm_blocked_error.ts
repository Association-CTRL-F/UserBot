import { UserError } from '../../core/errors/user_error.ts'

/** Le message privé n'a pas pu être remis (MP fermés ou bot bloqué) : rien n'est supprimé. */
export class OffTopicDmBlockedError extends UserError {
	readonly code = 'E_OFF_TOPIC_DM_BLOCKED'
}
