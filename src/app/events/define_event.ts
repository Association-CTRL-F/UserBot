import type { ClientEvents } from 'discord.js'
import type { AppContext } from '../app_context.ts'
import type { EventHandler } from './event_handler.ts'

type EventDefinition<TEvent extends keyof ClientEvents> = {
	readonly event: TEvent
	readonly once?: boolean
	readonly execute: (context: AppContext, ...args: ClientEvents[TEvent]) => Promise<void>
}

export function defineEvent<TEvent extends keyof ClientEvents>(
	definition: Readonly<EventDefinition<TEvent>>,
): EventHandler {
	return {
		name: definition.event,
		register: (client, context) => {
			const listener = (...args: ClientEvents[TEvent]): void => {
				definition.execute(context, ...args).catch((error: unknown) => {
					context.logger.error(
						{ error, event: definition.event },
						"Échec du traitement d'un évènement",
					)
				})
			}
			if (definition.once) {
				client.once(definition.event, listener)
			} else {
				client.on(definition.event, listener)
			}
		},
	}
}
