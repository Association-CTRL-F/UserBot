export type StaffRoleChanges = {
	readonly toAdd: readonly string[]
	readonly toRemove: readonly string[]
}

/** Rôles staff à ajouter et à retirer pour que le membre ait exactement la sélection. */
export function computeStaffRoleChanges(
	staffRoleIds: readonly string[],
	heldRoleIds: ReadonlySet<string>,
	selectedRoleIds: readonly string[],
): StaffRoleChanges {
	const selected = new Set(selectedRoleIds.filter((id) => staffRoleIds.includes(id)))
	return {
		toAdd: [...selected].filter((id) => !heldRoleIds.has(id)),
		toRemove: staffRoleIds.filter((id) => heldRoleIds.has(id) && !selected.has(id)),
	}
}
