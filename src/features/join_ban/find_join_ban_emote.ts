import type { JoinBanEmote } from './join_ban_emote.ts'

type ReactionEmoji = {
	readonly id: string | null
	readonly name: string | null
}

/** Réaction configurée correspondant à un emoji (Unicode par son nom, personnalisé par son id). */
export function findJoinBanEmote(
	emotes: readonly JoinBanEmote[],
	emoji: Readonly<ReactionEmoji>,
): JoinBanEmote | null {
	return (
		emotes.find(
			(emote) =>
				(emoji.id !== null && emote.key === emoji.id) ||
				(emoji.name !== null && emote.key === emoji.name),
		) ?? null
	)
}
