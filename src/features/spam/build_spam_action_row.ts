import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { SPAM_ACTION_PREFIX } from './spam_action.ts'

/** Boutons du rapport. Les customIds `spam-action:<action>:<reportId>` ne doivent jamais changer. */
export function buildSpamActionRow(reportId: string): ActionRowBuilder<ButtonBuilder> {
	return new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setCustomId(buildCustomId(SPAM_ACTION_PREFIX, 'ban', reportId))
			.setLabel('Ban')
			.setStyle(ButtonStyle.Danger),
		new ButtonBuilder()
			.setCustomId(buildCustomId(SPAM_ACTION_PREFIX, 'lift', reportId))
			.setLabel('Retirer la sanction')
			.setStyle(ButtonStyle.Success),
		new ButtonBuilder()
			.setCustomId(buildCustomId(SPAM_ACTION_PREFIX, 'keep', reportId))
			.setLabel('Conserver la sanction')
			.setStyle(ButtonStyle.Secondary),
	)
}
