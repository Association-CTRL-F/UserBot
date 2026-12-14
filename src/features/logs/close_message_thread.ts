import type { Message } from 'discord.js'

/** Fil créé à partir d'un message supprimé : archivé s'il contient des réponses, supprimé sinon. */
export async function closeMessageThread(message: Message<true>): Promise<void> {
	if (!message.hasThread || message.thread === null) {
		return
	}
	const thread = await message.thread.fetch().catch(() => null)
	if (thread === null || thread.archived) {
		return
	}
	if ((thread.messageCount ?? 0) > 1) {
		await thread.setArchived(true).catch(() => null)
	} else {
		await thread.delete().catch(() => null)
	}
}
