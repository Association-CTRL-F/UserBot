import { DuplicateHandlerError } from './duplicate_handler_error.ts'
import { HandlerIndex } from './handler_index.ts'
import type { CommandDefinition } from './interactions/command_definition.ts'
import type { ComponentHandler } from './interactions/component_handler.ts'
import type { Registry } from './registry.ts'

function addUnique<TValue>(
	map: Map<string, TValue>,
	key: string,
	value: TValue,
	description: string,
): void {
	if (map.has(key)) {
		throw new DuplicateHandlerError(`Doublon dans le registre : ${description}`)
	}
	map.set(key, value)
}

/** Construit les tables de recherche ; lève DuplicateHandlerError au moindre doublon. */
export function buildHandlerIndex(registry: Readonly<Registry>): HandlerIndex {
	const commands = new Map<string, CommandDefinition>()
	for (const command of registry.commands) {
		addUnique(
			commands,
			`${command.kind}:${command.data.name}`,
			command,
			`commande ${command.kind} « ${command.data.name} »`,
		)
	}

	const components = new Map<string, ComponentHandler>()
	for (const component of registry.components) {
		addUnique(
			components,
			`${component.kind}:${component.prefix}`,
			component,
			`composant ${component.kind} « ${component.prefix} »`,
		)
	}

	// Plusieurs domaines peuvent écouter le même évènement Discord : pas de contrôle de doublon ici.
	return new HandlerIndex(commands, components, registry.events)
}
