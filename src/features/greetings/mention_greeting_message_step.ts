import type { MessageStep } from '../messages/message_step.ts'

/** Salue l'auteur d'un message qui mentionne directement le bot (hors réponse, @everyone et rôles). */
export const mentionGreetingMessageStep: MessageStep = {
	name: 'mentionGreeting',
	run: async (message, context) => {
		const botUser = context.client.user
		if (
			botUser === null ||
			message.reference !== null ||
			!message.mentions.has(botUser, {
				ignoreEveryone: true,
				ignoreRoles: true,
				ignoreRepliedUser: true,
			})
		) {
			return 'continue'
		}
		await message.channel.send(`Salut ${message.author.toString()} !`)
		return 'continue'
	},
}
