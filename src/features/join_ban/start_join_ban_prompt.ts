import type { GuildMember, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { JoinBanPromptRepository } from './join_ban_prompt_repository.ts'
import { loadJoinBanEmotes } from './load_join_ban_emotes.ts'

const WATCH_DURATION_MS = 12 * 60 * 60 * 1000

/**
 * Prépare le bannissement par réaction sur le log d'arrivée d'un membre : réactions proposées
 * aux modérateurs et état durable en base (`join_ban_prompts`).
 * Contrat partagé entre l'accueil (appelant) et le domaine join_ban (implémentation).
 */
export async function startJoinBanPrompt(
	joinLogMessage: Message<true>,
	member: GuildMember,
	context: AppContext,
): Promise<void> {
	if (!member.bannable) {
		await joinLogMessage.react('🚫').catch(() => null)
		return
	}
	try {
		const emotes = await loadJoinBanEmotes(context)
		// La ligne existe avant les réactions : un clic immédiat d'un modérateur est déjà pris en compte.
		await new JoinBanPromptRepository(context.db.userbot).create({
			messageId: joinLogMessage.id,
			guildId: joinLogMessage.guildId,
			channelId: joinLogMessage.channelId,
			userId: member.id,
			expiresAt: new Date(Date.now() + WATCH_DURATION_MS),
		})
		for (const emote of emotes) {
			await joinLogMessage.react(emote.key).catch((error: unknown) => {
				context.logger.warn(
					{ error, emoji: emote.key },
					"Réaction de bannissement à l'arrivée impossible",
				)
			})
		}
	} catch (error) {
		context.logger.warn(
			{ error, userId: member.id },
			"Bannissement par réaction à l'arrivée indisponible",
		)
		await joinLogMessage.react('⚠️').catch(() => null)
	}
}
