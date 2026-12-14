import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { VOTE_PREFIX } from './vote_prefix.ts'

/** Boutons ✅ ⌛ ❌ d'un vote anonyme. */
export function buildVoteButtons(): ActionRowBuilder<ButtonBuilder> {
	return new ActionRowBuilder<ButtonBuilder>().addComponents(
		new ButtonBuilder()
			.setEmoji('✅')
			.setCustomId(buildCustomId(VOTE_PREFIX, 'yes'))
			.setStyle(ButtonStyle.Secondary),
		new ButtonBuilder()
			.setEmoji('⌛')
			.setCustomId(buildCustomId(VOTE_PREFIX, 'wait'))
			.setStyle(ButtonStyle.Secondary),
		new ButtonBuilder()
			.setEmoji('❌')
			.setCustomId(buildCustomId(VOTE_PREFIX, 'no'))
			.setStyle(ButtonStyle.Secondary),
	)
}
