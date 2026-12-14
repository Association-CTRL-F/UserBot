import { EmbedBuilder } from 'discord.js'
import type { Giveaway } from './giveaway.ts'

export function buildGiveawayEndEmbed(
	giveaway: Readonly<Giveaway>,
	winnerIds: readonly string[],
): EmbedBuilder {
	const winnersLabel =
		winnerIds.length === 0
			? 'Gagnants'
			: `${winnerIds.length} gagnant${winnerIds.length > 1 ? 's' : ''}`
	return new EmbedBuilder()
		.setColor('#BB2528')
		.setTitle('🎁 GIVEAWAY TERMINÉ 🎁')
		.addFields(
			{ name: 'Organisateur', value: `<@${giveaway.hostUserId}>` },
			{ name: 'Prix', value: giveaway.prize },
			{
				name: winnersLabel,
				value:
					winnerIds.length === 0
						? 'Aucun participant éligible'
						: winnerIds.map((id) => `<@${id}>`).join(', '),
			},
		)
		.setTimestamp()
}
