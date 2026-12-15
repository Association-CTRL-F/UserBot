import { defineEvent } from '../../app/events/define_event.ts'
import { withSpan } from '../../core/telemetry/with_span.ts'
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
				// Une trace par étape : on voit laquelle a consommé le message, et ce qu'elle a fait.
				const outcome = await withSpan(
					`message.step ${step.name}`,
					{ attributes: { 'userbot.message_step': step.name } },
					async (span) => {
						const result = await step.run(message, context)
						span.setAttribute('userbot.message_step.outcome', result)
						return result
					},
				)
				if (outcome === 'stop') {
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
