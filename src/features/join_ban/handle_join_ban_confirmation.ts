import type { GuildMember, Message, MessageReaction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { executeJoinBan } from './execute_join_ban.ts'
import type { JoinBanPrompt } from './join_ban_prompt.ts'
import { JoinBanPromptRepository } from './join_ban_prompt_repository.ts'
import { loadJoinBanEmotes } from './load_join_ban_emotes.ts'
import { removeBotReactions } from './remove_bot_reactions.ts'

/**
 * Phase de confirmation : ✅ du modérateur qui a choisi la raison. La transition `done` est
 * atomique : seul le premier clic bannit.
 */
export async function handleJoinBanConfirmation(
	reaction: MessageReaction,
	moderator: GuildMember,
	prompt: JoinBanPrompt,
	joinLogMessage: Message<true>,
	context: AppContext,
): Promise<void> {
	if (reaction.emoji.name !== '✅' || moderator.id !== prompt.moderatorUserId) {
		return
	}
	const claimed = await new JoinBanPromptRepository(context.db.userbot).markDone(
		prompt.messageId,
		moderator.id,
	)
	if (!claimed) {
		return
	}
	await removeBotReactions(joinLogMessage)

	const emotes = await loadJoinBanEmotes(context).catch(() => [])
	const emote = emotes.find((candidate) => candidate.key === prompt.selectedEmoji) ?? null
	if (emote === null) {
		context.logger.warn(
			{ messageId: prompt.messageId, emoji: prompt.selectedEmoji },
			'Raison de bannissement introuvable dans la configuration',
		)
		await joinLogMessage.react('❌').catch(() => null)
		return
	}
	await executeJoinBan({
		context,
		joinLogMessage,
		moderator,
		targetUserId: prompt.userId,
		reason: emote.reason,
	})
}
