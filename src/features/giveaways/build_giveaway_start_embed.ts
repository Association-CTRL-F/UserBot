import { EmbedBuilder } from 'discord.js'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import type { Giveaway } from './giveaway.ts'

export function buildGiveawayStartEmbed(giveaway: Readonly<Giveaway>, endsAt: Date): EmbedBuilder {
	return new EmbedBuilder()
		.setColor('#BB2528')
		.setTitle('🎁 GIVEAWAY 🎁')
		.setDescription('Réagissez avec 🎉 pour participer !')
		.addFields(
			{ name: 'Organisateur', value: `<@${giveaway.hostUserId}>` },
			{ name: 'Prix', value: giveaway.prize },
			{ name: 'Nombre de gagnants', value: String(giveaway.winnerCount) },
			{ name: 'Fin', value: formatDiscordTimestamp(endsAt, true) },
		)
		.setTimestamp(endsAt)
}
