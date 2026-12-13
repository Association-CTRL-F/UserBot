import { doctorCommand } from '../features/setup/doctor_command.ts'
import { pingCommand } from '../features/info/ping_command.ts'
import { clientErrorEvent } from './events/client_error_event.ts'
import { clientReadyEvent } from './events/client_ready_event.ts'
import type { EventHandler } from './events/event_handler.ts'
import { interactionCreateEvent } from './events/interaction_create_event.ts'
import { shardErrorEvent } from './events/shard_error_event.ts'
import type { CommandDefinition } from './interactions/command_definition.ts'
import type { ComponentHandler } from './interactions/component_handler.ts'

export type Registry = {
	readonly commands: readonly CommandDefinition[]
	readonly components: readonly ComponentHandler[]
	readonly events: readonly EventHandler[]
}

/** Liste explicite de tous les handlers : aucun scan de dossier. */
export const registry: Registry = {
	commands: [pingCommand, doctorCommand],
	components: [],
	events: [clientReadyEvent, interactionCreateEvent, clientErrorEvent, shardErrorEvent],
}
