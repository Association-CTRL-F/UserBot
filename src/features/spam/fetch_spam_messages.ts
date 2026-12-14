import type { Guild, Message } from 'discord.js'

type SpamMessageRef = {
	readonly channelId: string
	readonly messageId: string
}

/**
 * Retrouve les messages d'un spam à partir de leurs références (le cache mémoire ne les garde pas).
 * Le message courant est réutilisé tel quel ; ceux déjà supprimés ou inaccessibles sont ignorés.
 */
export async function fetchSpamMessages(
	guild: Guild,
	refs: readonly SpamMessageRef[],
	current: Message<true>,
): Promise<Message<true>[]> {
	const messages = await Promise.all(
		refs.map(async (ref): Promise<Message<true> | null> => {
			if (ref.messageId === current.id) {
				return current
			}
			const channel = guild.channels.cache.get(ref.channelId)
			if (!channel?.isTextBased()) {
				return null
			}
			return channel.messages.fetch(ref.messageId).catch(() => null)
		}),
	)
	return messages.filter((message) => message !== null)
}
