import { defineEvent } from '../../app/events/define_event.ts'
import { reactionHandlers } from './reaction_handlers.ts'

export const messageReactionAddEvent = defineEvent({
	event: 'messageReactionAdd',
	execute: async (context, partialReaction, partialUser) => {
		if (partialReaction.message.guildId !== context.config.current.guild.GUILD_ID) {
			return
		}
		let reaction
		let user
		try {
			reaction = partialReaction.partial ? await partialReaction.fetch() : partialReaction
			user = partialUser.partial ? await partialUser.fetch() : partialUser
			if (reaction.message.partial) {
				await reaction.message.fetch()
			}
		} catch (error) {
			// Message ou réaction supprimés entre-temps : rien à traiter.
			context.logger.debug({ error }, "Récupération d'une réaction partielle impossible")
			return
		}
		if (user.bot) {
			return
		}
		for (const handler of reactionHandlers) {
			try {
				if (handler.matches(reaction, user, context)) {
					await handler.run(reaction, user, context)
				}
			} catch (error) {
				context.logger.error(
					{ error, handler: handler.name, messageId: reaction.message.id },
					"Échec d'un handler de réaction",
				)
			}
		}
	},
})
