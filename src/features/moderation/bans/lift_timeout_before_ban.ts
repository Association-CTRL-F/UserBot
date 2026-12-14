/** Ce qu'il faut d'un membre pour lever puis rétablir son exclusion temporaire (timeout). */
export type TimeoutTarget = {
	readonly communicationDisabledUntilTimestamp: number | null
	readonly moderatable: boolean
	readonly timeout: (duration: number | null, reason?: string) => Promise<unknown>
}

/** Rétablit le timeout levé, pour le temps qu'il lui restait ; sans effet si rien n'a été levé. */
export type RestoreTimeout = () => Promise<void>

const LIFT_REASON = 'Exclusion temporaire levée avant bannissement'
const RESTORE_REASON = 'Exclusion temporaire rétablie après un bannissement en échec'

/**
 * Discord conserve le timeout d'un membre banni : sans cette levée, il le retrouverait en
 * revenant après un déban. Lève le timeout en cours et renvoie de quoi le rétablir si le ban
 * échoue. Lève si Discord refuse la levée.
 */
export async function liftTimeoutBeforeBan(
	member: Readonly<TimeoutTarget> | null,
	now: () => number = Date.now,
): Promise<RestoreTimeout> {
	const until = member?.communicationDisabledUntilTimestamp ?? null
	if (member === null || until === null || until <= now() || !member.moderatable) {
		return () => Promise.resolve()
	}
	await member.timeout(null, LIFT_REASON)
	return async () => {
		const remaining = until - now()
		if (remaining > 0) {
			await member.timeout(remaining, RESTORE_REASON)
		}
	}
}
