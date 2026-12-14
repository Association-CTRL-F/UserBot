import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { GiveawayNotFoundError } from './giveaway_not_found_error.ts'
import { GiveawayRepository } from './giveaway_repository.ts'
import { readGiveawayOptions } from './read_giveaway_options.ts'

export async function giveawayEdit(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const options = readGiveawayOptions(interaction)
	const updated = await new GiveawayRepository(context.db.userbot).updateDraft({
		...options,
		id,
		guildId: interaction.guildId,
	})
	if (!updated) {
		throw new GiveawayNotFoundError("Ce giveaway n'existe pas ou n'est plus un brouillon.")
	}
	await interaction.reply({ content: `Giveaway #${id} modifié.`, flags: MessageFlags.Ephemeral })
}
