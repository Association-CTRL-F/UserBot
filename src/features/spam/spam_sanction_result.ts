import type { SPAM_SANCTION_TYPE } from './spam_sanction_type.ts'

/** Issue de la sanction automatique : appliquée (timeout ou rôle Muted) ou échec avec la raison. */
export type SpamSanctionResult =
	| {
			readonly ok: true
			readonly type: typeof SPAM_SANCTION_TYPE.timeout | typeof SPAM_SANCTION_TYPE.muteRole
			readonly label: string
	  }
	| {
			readonly ok: false
			readonly type: typeof SPAM_SANCTION_TYPE.none
			readonly label: 'Aucune'
			readonly error: string
	  }
