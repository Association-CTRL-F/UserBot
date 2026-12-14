import { ThreadAutoArchiveDuration } from 'discord.js'
import type { ReactionHandler } from '../messages/reaction_handler.ts'

const THREAD_EMOJI = '💬'
const THREAD_NAME_MAX_LENGTH = 100

/** Un clic sur 💬 dans un salon à fils ouvre un fil sous le message (s'il n'en a pas déjà un). */
export const autoThreadReactionHandler: ReactionHandler = {
	name: 'autoThread',
	matches: (reaction, _user, context) =>
		reaction.emoji.name === THREAD_EMOJI &&
		context.config.current.guild.managers.THREADS_MANAGER_CHANNELS_IDS.includes(
			reaction.message.channelId,
		),
	run: async (reaction, user) => {
		const message = reaction.message
		if (message.partial || !message.inGuild()) {
			return
		}
		try {
			if (!message.hasThread) {
				const authorName = message.member?.displayName ?? message.author.username
				await message.startThread({
					name: `Thread de ${authorName}`.slice(0, THREAD_NAME_MAX_LENGTH),
					autoArchiveDuration: ThreadAutoArchiveDuration.OneDay,
				})
			}
		} finally {
			// Seule la réaction de l'utilisateur est retirée : celle du bot reste cliquable.
			await reaction.users.remove(user.id)
		}
	},
}
