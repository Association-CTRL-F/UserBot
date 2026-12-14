/** États d'un signalement de spam : `pending` jusqu'à la décision d'un modérateur. */
export const SPAM_REPORT_STATUS = {
	pending: 'pending',
	banned: 'banned',
	lifted: 'lifted',
	kept: 'kept',
} as const

export type SpamReportStatus = (typeof SPAM_REPORT_STATUS)[keyof typeof SPAM_REPORT_STATUS]

/** États d'une décision (tout sauf `pending`). */
export type SpamReportDecision = Exclude<SpamReportStatus, 'pending'>
