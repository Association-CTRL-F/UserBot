import type { MessageReaction } from 'discord.js'

const PAGE_SIZE = 100

/** Identifiants de tous les humains ayant réagi (l'API renvoie 100 utilisateurs par page, par ordre d'ID). */
export async function fetchReactionUserIds(reaction: MessageReaction): Promise<readonly string[]> {
	const ids: string[] = []
	let after: string | undefined
	for (;;) {
		const page = await reaction.users.fetch({ limit: PAGE_SIZE, after })
		for (const user of page.values()) {
			if (!user.bot) {
				ids.push(user.id)
			}
		}
		const lastId = page.lastKey()
		if (page.size < PAGE_SIZE || lastId === undefined) {
			return ids
		}
		after = lastId
	}
}
