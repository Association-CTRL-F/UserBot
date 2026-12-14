import type { BanMemberResult } from './ban_member.ts'
import { describeBanDmStatus } from './describe_ban_dm_status.ts'

type BanOutcomeInput = {
	readonly result: Readonly<BanMemberResult>
	/** Une preuve a été demandée mais n'a pas pu être récupérée. */
	readonly proofMissing: boolean
	readonly hasProof: boolean
}

/** Notes à ajouter au compte rendu d'un ban : message privé, preuve, base de données, log. */
export function describeBanOutcome(input: Readonly<BanOutcomeInput>): string {
	const { result } = input
	const notes = [describeBanDmStatus(result.dmStatus)]
	if (input.proofMissing) {
		notes.push("\n\n⚠️ La preuve n'a pas pu être récupérée : elle n'est pas jointe au log.")
	} else if (input.hasProof) {
		notes.push(result.logPosted ? '\n\nPreuve : jointe au log de bannissement' : '')
	}
	if (!result.banLogSaved) {
		notes.push("\n\n⚠️ Le ban n'a pas pu être enregistré dans la base de modération.")
	}
	if (!result.logPosted) {
		notes.push("\n\n⚠️ Le log de bannissement n'a pas pu être publié.")
	}
	return notes.join('')
}
