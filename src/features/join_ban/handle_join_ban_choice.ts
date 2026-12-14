import type { GuildMember, Message, MessageReaction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { findJoinBanEmote } from './find_join_ban_emote.ts'
import { JoinBanPromptRepository } from './join_ban_prompt_repository.ts'
import { loadJoinBanEmotes } from './load_join_ban_emotes.ts'
import { removeBotReactions } from './remove_bot_reactions.ts'

const CONFIRMATION_DURATION_MS = 5 * 60 * 1000

/**
 * Phase d'attente : le premier modérateur à choisir une raison passe la proposition en
 * confirmation. Les réactions du bot sont remplacées par ✅, à cliquer par le même modérateur.
 */
export async function handleJoinBanChoice(
	reaction: MessageReaction,
	moderator: GuildMember,
	joinLogMessage: Message<true>,
	context: AppContext,
): Promise<void> {
	const emotes = await loadJoinBanEmotes(context)
	const emote = findJoinBanEmote(emotes, reaction.emoji)
	if (emote === null) {
		return
	}
	const started = await new JoinBanPromptRepository(context.db.userbot).startConfirmation(
		joinLogMessage.id,
		emote.key,
		moderator.id,
		new Date(Date.now() + CONFIRMATION_DURATION_MS),
	)
	if (!started) {
		return
	}
	await removeBotReactions(joinLogMessage)
	await joinLogMessage.react('✅').catch(() => null)
}
