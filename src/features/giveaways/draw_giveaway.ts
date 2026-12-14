import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildGiveawayEndEmbed } from './build_giveaway_end_embed.ts'
import { fetchReactionUserIds } from './fetch_reaction_user_ids.ts'
import type { Giveaway } from './giveaway.ts'
import { GiveawayUnavailableError } from './giveaway_unavailable_error.ts'
import { selectWinners } from './select_winners.ts'

const PARTICIPATION_EMOJI = '🎉'

export type GiveawayDraw = {
	readonly winnerIds: readonly string[]
	/** Exclusions du giveaway complétées des gagnants tirés (pour qu'un reroll ne les reprenne pas). */
	readonly excludedUserIds: readonly string[]
}

async function fetchGiveawayMessage(
	context: AppContext,
	giveaway: Readonly<Giveaway>,
): Promise<Message> {
	if (giveaway.messageId === null) {
		throw new GiveawayUnavailableError("Ce giveaway n'a pas de message associé.")
	}
	const channel = await context.client.channels.fetch(giveaway.channelId).catch(() => null)
	if (channel?.isTextBased() !== true) {
		throw new GiveawayUnavailableError('Le salon du giveaway est introuvable.')
	}
	try {
		return await channel.messages.fetch(giveaway.messageId)
	} catch (error) {
		if (error instanceof DiscordAPIError && error.code === RESTJSONErrorCodes.UnknownMessage) {
			throw new GiveawayUnavailableError('Le message du giveaway a été supprimé.')
		}
		throw error
	}
}

/**
 * Tire les gagnants parmi tous les participants (réaction 🎉, bots et exclus écartés), puis
 * met le message à jour et félicite les gagnants. Ne touche pas à la base : c'est à l'appelant d'enregistrer.
 */
export async function drawGiveaway(
	context: AppContext,
	giveaway: Readonly<Giveaway>,
): Promise<GiveawayDraw> {
	const message = await fetchGiveawayMessage(context, giveaway)
	const reaction = message.reactions.cache.get(PARTICIPATION_EMOJI)
	const participantIds = reaction ? await fetchReactionUserIds(reaction) : []
	const winnerIds = selectWinners(participantIds, giveaway.excludedUserIds, giveaway.winnerCount)

	await message.edit({ embeds: [buildGiveawayEndEmbed(giveaway, winnerIds)] })
	await message.reply({
		content:
			winnerIds.length > 0
				? `🎉 Félicitations ${winnerIds.map((id) => `<@${id}>`).join(', ')} !`
				: 'Giveaway terminé sans participant éligible.',
		allowedMentions: { users: [...winnerIds] },
	})
	return { winnerIds, excludedUserIds: [...giveaway.excludedUserIds, ...winnerIds] }
}
