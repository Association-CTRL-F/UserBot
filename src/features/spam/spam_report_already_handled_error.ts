import { UserError } from '../../core/errors/user_error.ts'

export class SpamReportAlreadyHandledError extends UserError {
	readonly code = 'E_SPAM_REPORT_ALREADY_HANDLED'
}
