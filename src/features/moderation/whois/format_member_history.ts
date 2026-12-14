export type MemberHistoryCounts = {
	readonly warnings: number
	readonly bans: number
	readonly unbanRequests: number
}

/** Champ « Historique » de `/whois`. */
export function formatMemberHistory(counts: Readonly<MemberHistoryCounts>): string {
	return [
		`Nombre d'avertissement(s) : ${counts.warnings}`,
		`A déjà été banni : ${counts.bans} fois`,
		`Demande(s) de levée de bannissement : ${counts.unbanRequests}`,
	].join('\n')
}
