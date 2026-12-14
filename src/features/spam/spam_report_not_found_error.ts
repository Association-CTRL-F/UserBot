import { UserError } from '../../core/errors/user_error.ts'

export class SpamReportNotFoundError extends UserError {
	readonly code = 'E_SPAM_REPORT_NOT_FOUND'
}
