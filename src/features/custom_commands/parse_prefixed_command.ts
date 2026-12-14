import { escapeRegex } from '../../shared/escape_regex.ts'

export type ParsedCommand = {
	readonly name: string
	readonly args: string
}

/** Extrait le nom (en minuscules) et les arguments d'un message de la forme `<préfixe>nom args`. */
export function parsePrefixedCommand(content: string, prefix: string): ParsedCommand | null {
	if (prefix === '' || !content.startsWith(prefix)) {
		return null
	}
	const match = new RegExp(`^${escapeRegex(prefix)}([a-zA-Z0-9]+)(\\s+(.*))?$`).exec(content)
	const name = match?.[1]
	if (name === undefined) {
		return null
	}
	return { name: name.toLowerCase(), args: match?.[3] ?? '' }
}
