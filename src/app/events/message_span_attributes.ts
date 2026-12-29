import type { Attributes } from '@opentelemetry/api'

type MessageSpanSource = {
	readonly id: string
	readonly channelId: string
	readonly author?: Readonly<{ id: string }> | null
}

/**
 * Attributs de trace pour un message Discord. Un message partiel (`messageUpdate`
 * sur un message non en cache) peut avoir un auteur nul ou absent : on omet alors
 * l'identifiant utilisateur au lieu de faire échouer l'évènement.
 */
export function messageSpanAttributes(message: Readonly<MessageSpanSource>): Attributes {
	return {
		'discord.message.id': message.id,
		'discord.channel.id': message.channelId,
		...(message.author ? { 'discord.user.id': message.author.id } : {}),
	}
}
