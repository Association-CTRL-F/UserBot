export type TargetHierarchyInput = {
	readonly moderatorId: string
	readonly guildOwnerId: string
	readonly moderatorHighestRolePosition: number
	/** `null` quand la cible n'est pas (ou plus) membre du serveur : rien à comparer. */
	readonly target: {
		readonly id: string
		readonly highestRolePosition: number
	} | null
}

export type TargetHierarchyResult =
	{ readonly allowed: true } | { readonly allowed: false; readonly reason: string }

/** Vérifie qu'un modérateur peut agir sur une cible : pas lui-même, pas le propriétaire, rôle strictement inférieur. */
export function ensureTargetHierarchy(
	input: Readonly<TargetHierarchyInput>,
): TargetHierarchyResult {
	const { target, moderatorId, guildOwnerId } = input
	if (target === null) {
		return { allowed: true }
	}
	if (target.id === moderatorId) {
		return { allowed: false, reason: 'Tu ne peux pas te cibler toi-même.' }
	}
	if (target.id === guildOwnerId) {
		return { allowed: false, reason: 'Le propriétaire du serveur ne peut pas être ciblé.' }
	}
	if (
		target.highestRolePosition >= input.moderatorHighestRolePosition &&
		moderatorId !== guildOwnerId
	) {
		return { allowed: false, reason: 'Ce membre possède un rôle supérieur ou égal au tien.' }
	}
	return { allowed: true }
}
