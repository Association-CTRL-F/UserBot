import { PermissionFlagsBits } from 'discord.js'
import { TtlSet } from '../../core/cache/ttl_set.ts'
import type { ReactionHandler } from '../messages/reaction_handler.ts'
import { handleJoinBanChoice } from './handle_join_ban_choice.ts'
import { handleJoinBanConfirmation } from './handle_join_ban_confirmation.ts'
import { JoinBanPromptRepository } from './join_ban_prompt_repository.ts'

const NO_PROMPT_TTL_MS = 5 * 60 * 1000

/** Messages du salon d'arrivées sans proposition en cours : évite une requête par réaction. */
const messagesWithoutPrompt = new TtlSet<string>({ maxSize: 5_000 })

/**
 * Bannissement par réaction sur le log d'arrivée d'un membre : choix de la raison puis ✅ de
 * confirmation, réservés aux modérateurs ayant BanMembers dans le salon. L'état est en base, il
 * survit aux redémarrages.
 */
export const joinBanReactionHandler: ReactionHandler = {
	name: 'join_ban',
	matches: (reaction, _user, context) =>
		reaction.message.channelId === context.config.current.guild.channels.LEAVE_JOIN_CHANNEL_ID,
	run: async (reaction, user, context) => {
		const message = reaction.message
		if (!message.inGuild() || messagesWithoutPrompt.has(message.id)) {
			return
		}
		const moderator = await message.guild.members.fetch(user.id).catch(() => null)
		if (
			moderator === null ||
			!message.channel.permissionsFor(moderator).has(PermissionFlagsBits.BanMembers)
		) {
			return
		}
		const prompt = await new JoinBanPromptRepository(context.db.userbot).findActive(message.id)
		if (prompt === null) {
			messagesWithoutPrompt.add(message.id, NO_PROMPT_TTL_MS)
			return
		}
		if (prompt.status === 'watching') {
			await handleJoinBanChoice(reaction, moderator, message, context)
		} else {
			await handleJoinBanConfirmation(reaction, moderator, prompt, message, context)
		}
	},
}
