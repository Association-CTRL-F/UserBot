import type { Message } from 'discord.js'

/** Retire toutes les réactions posées par le bot sur ce message. */
export async function removeBotReactions(message: Message): Promise<void> {
	const botId = message.client.user.id
	await Promise.all(
		message.reactions.cache
			.filter((reaction) => reaction.me)
			.map((reaction) => reaction.users.remove(botId).catch(() => null)),
	)
}
