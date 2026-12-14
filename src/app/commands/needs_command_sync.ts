import { normalizeApplicationCommand } from './normalize_application_command.ts'
import type { NormalizedCommand } from './normalize_application_command.ts'

/** Commandes globales, ou propres à un serveur (développement). */
export type CommandScope = 'global' | 'guild'

function canonical(commands: readonly NormalizedCommand[], scope: CommandScope): string {
	const sorted = [...commands]
		// Discord ne garde pas `contexts` sur une commande de serveur (il renvoie null).
		.map((command) => (scope === 'guild' ? { ...command, contexts: null } : command))
		.sort((left, right) => left.type - right.type || left.name.localeCompare(right.name))
	return JSON.stringify(sorted)
}

/**
 * Compare les commandes enregistrées chez Discord à celles du bot. Renvoie `true` s'il faut
 * les republier : une commande ajoutée, retirée ou modifiée, ou une réponse illisible.
 */
export function needsCommandSync(
	registered: readonly unknown[],
	local: readonly unknown[],
	scope: CommandScope,
): boolean {
	const localCommands = local.map((command) => normalizeApplicationCommand(command))
	let registeredCommands: NormalizedCommand[]
	try {
		registeredCommands = registered.map((command) => normalizeApplicationCommand(command))
	} catch {
		// Réponse de Discord inattendue : republier est sans risque (écrasement complet).
		return true
	}
	return canonical(registeredCommands, scope) !== canonical(localCommands, scope)
}
