function show(ids: readonly string[]): string {
	return ids.length === 0 ? '*aucun*' : ids.map((id) => `<#${id}>`).join(' ')
}

/** Ligne « libellé : ancienne liste → nouvelle liste » pour une liste de salons. */
export function describeListChange(
	label: string,
	before: readonly string[],
	after: readonly string[],
): string {
	return `${label} : ${show(before)} → ${show(after)}`
}
