import { routeInteraction } from '../interactions/interaction_router.ts'
import { defineEvent } from './define_event.ts'

export const interactionCreateEvent = defineEvent({
	event: 'interactionCreate',
	execute: async (context, interaction) => {
		await routeInteraction(interaction, context)
	},
})
