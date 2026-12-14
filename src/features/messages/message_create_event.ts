import { defineEvent } from '../../app/events/define_event.ts'
import { messageSteps } from './message_steps.ts'

export const messageCreateEvent = defineEvent({
	event: 'messageCreate',
	execute: async (context, message) => {
		if (message.author.bot || message.system || message.webhookId !== null) {
			return
		}
		if (!message.inGuild() || message.guildId !== context.config.current.guild.GUILD_ID) {
			return
		}
		for (const step of messageSteps) {
			try {
				if ((await step.run(message, context)) === 'stop') {
					return
				}
			} catch (error) {
				// Une étape en échec ne bloque pas les suivantes.
				context.logger.error(
					{ error, step: step.name, messageId: message.id },
					"Échec d'une étape du traitement des messages",
				)
			}
		}
	},
})
