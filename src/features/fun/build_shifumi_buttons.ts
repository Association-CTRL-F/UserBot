import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { SHIFUMI_CHOICES } from './shifumi_choice.ts'

const EMOJIS = { pierre: '🪨', feuille: '📰', ciseaux: '✂️' } as const

/** Boutons de choix ; leur customId (`shifumi:<choix>`) n'est lu que par le collecteur de la partie. */
export function buildShifumiButtons(): ActionRowBuilder<ButtonBuilder> {
	return new ActionRowBuilder<ButtonBuilder>().addComponents(
		SHIFUMI_CHOICES.map((choice) =>
			new ButtonBuilder()
				.setCustomId(buildCustomId('shifumi', choice))
				.setEmoji(EMOJIS[choice])
				.setStyle(ButtonStyle.Secondary),
		),
	)
}
