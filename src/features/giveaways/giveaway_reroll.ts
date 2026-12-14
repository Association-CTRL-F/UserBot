import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import { drawGiveaway } from './draw_giveaway.ts'
import { GiveawayRepository } from './giveaway_repository.ts'
import { requireGiveaway } from './require_giveaway.ts'

export async function giveawayReroll(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const repository = new GiveawayRepository(context.db.userbot)
	await requireGiveaway(repository, id, interaction.guildId)
	const giveaway = await repository.claimForReroll(id, interaction.guildId)
	if (giveaway === null) {
		throw new ActionNotAllowedError(
			'Le giveaway doit être terminé ou en erreur avant un reroll.',
		)
	}

	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	try {
		const draw = await drawGiveaway(context, giveaway)
		await repository.finish(id, draw.winnerIds, draw.excludedUserIds)
		await interaction.editReply(
			draw.winnerIds.length > 0
				? `Nouveau tirage : ${draw.winnerIds.map((winnerId) => `<@${winnerId}>`).join(', ')}`
				: 'Aucun nouveau participant éligible.',
		)
	} catch (error) {
		await repository.fail(id, error instanceof Error ? error.message : String(error))
		await interaction.deleteReply().catch(() => null)
		throw error
	}
}
