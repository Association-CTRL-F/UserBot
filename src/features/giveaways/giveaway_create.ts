import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { GiveawayRepository } from './giveaway_repository.ts'
import { readGiveawayOptions } from './read_giveaway_options.ts'

export async function giveawayCreate(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const options = readGiveawayOptions(interaction)
	const id = await new GiveawayRepository(context.db.userbot).createDraft({
		...options,
		guildId: interaction.guildId,
		hostUserId: interaction.user.id,
	})
	await interaction.reply({
		content: `Giveaway #${id} créé comme brouillon. Lance-le avec \`/giveaway start\`.`,
		flags: MessageFlags.Ephemeral,
	})
}
