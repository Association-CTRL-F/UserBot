import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { GiveawayRepository } from './giveaway_repository.ts'
import { requireGiveaway } from './require_giveaway.ts'

export async function giveawayEnd(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const repository = new GiveawayRepository(context.db.userbot)
	const giveaway = await requireGiveaway(repository, id, interaction.guildId)
	if (giveaway.status !== 'running' || !(await repository.endNow(id, interaction.guildId))) {
		throw new ActionNotAllowedError("Ce giveaway n'est pas en cours.")
	}
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	await context.scheduler.tick()
	await interaction.editReply('Fin du giveaway déclenchée.')
}
