/** Sanctions automatiques ; les valeurs sont celles stockées dans `spam_reports.sanction_type`. */
export const SPAM_SANCTION_TYPE = {
	timeout: 'timeout',
	muteRole: 'mute_role',
	none: 'none',
} as const

export type SpamSanctionType = (typeof SPAM_SANCTION_TYPE)[keyof typeof SPAM_SANCTION_TYPE]
