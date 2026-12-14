/** Mention Discord d'un identifiant de salon ou de rôle, ou « aucun » s'il est absent. */
function mention(prefix: '#' | '@&', id: string | null): string {
	return id === null ? '*aucun*' : `<${prefix}${id}>`
}

/** Ligne « libellé : ancien → nouveau » pour un salon (`#`) ou un rôle (`@&`). */
export function describeIdChange(
	kind: 'channel' | 'role',
	label: string,
	before: string | null,
	after: string | null,
): string {
	const prefix = kind === 'channel' ? '#' : '@&'
	return `${label} : ${mention(prefix, before)} → ${mention(prefix, after)}`
}
