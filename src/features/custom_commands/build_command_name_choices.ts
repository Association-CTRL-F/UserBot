import type { CustomCommandSummary } from './custom_command_repository.ts'

export type CommandNameChoice = {
	readonly name: string
	readonly value: string
}

/** Quelles commandes proposer : toutes, ou seulement celles qu'on peut activer/désactiver. */
export type CommandNameFilter = 'all' | 'active' | 'inactive'

const MAX_CHOICES = 25

/**
 * Propositions d'autocomplétion du nom d'une commande (25 au plus) : celles qui commencent par la
 * saisie d'abord, puis celles qui la contiennent. Une commande désactivée est signalée.
 */
export function buildCommandNameChoices(
	commands: readonly CustomCommandSummary[],
	query: string,
	filter: CommandNameFilter,
): CommandNameChoice[] {
	const needle = query.trim().toLowerCase()
	const candidates = commands.filter(
		(command) =>
			command.name.includes(needle) &&
			(filter === 'all' || command.isActive === (filter === 'active')),
	)
	const ranked = [
		...candidates.filter((command) => command.name.startsWith(needle)),
		...candidates.filter((command) => !command.name.startsWith(needle)),
	]
	return ranked.slice(0, MAX_CHOICES).map((command) => ({
		name: command.isActive ? command.name : `${command.name} (désactivée)`,
		value: command.name,
	}))
}
