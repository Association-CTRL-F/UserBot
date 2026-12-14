import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { GiveawayRepository } from './giveaway_repository.ts'
import { requireGiveaway } from './require_giveaway.ts'

export async function giveawayDel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const repository = new GiveawayRepository(context.db.userbot)
	await requireGiveaway(repository, id, interaction.guildId)
	if (!(await repository.deleteDraft(id, interaction.guildId))) {
		throw new ActionNotAllowedError('Seul un brouillon peut être supprimé.')
	}
	await interaction.reply({ content: 'Brouillon supprimé.', flags: MessageFlags.Ephemeral })
}
