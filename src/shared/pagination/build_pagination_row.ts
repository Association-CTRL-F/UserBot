import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'

/** Rangée ◀ ▶ ; un bouton est désactivé quand on est à la première ou à la dernière page. */
export function buildPaginationRow(
	token: string,
	page: number,
	totalPages: number,
): ActionRowBuilder<ButtonBuilder> {
	return new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(buildCustomId('pagination', token, 'previous'))
			.setEmoji('◀️')
			.setStyle(ButtonStyle.Secondary)
			.setDisabled(page <= 1),
		new ButtonBuilder()
			.setCustomId(buildCustomId('pagination', token, 'next'))
			.setEmoji('▶️')
			.setStyle(ButtonStyle.Secondary)
			.setDisabled(page >= totalPages),
	)
}
