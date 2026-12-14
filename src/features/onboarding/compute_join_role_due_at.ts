/** Échéance de retrait du rôle d'arrivée : `since + délai`, ou `now` si c'est déjà dépassé. */
export function computeJoinRoleDueAt(since: Date, timeoutMs: number, now: Date): Date {
	return new Date(Math.max(since.getTime() + timeoutMs, now.getTime()))
}
