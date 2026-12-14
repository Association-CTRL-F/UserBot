import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { AlertNotFoundError } from './alert_not_found_error.ts'
import { AlertRepository } from './alert_repository.ts'
import { alertsCache } from './alerts_cache.ts'

export async function alertmeDel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = interaction.options.getInteger('id', true)
	const deleted = await new AlertRepository(context.db.userbot).deleteOwned(
		interaction.guildId,
		interaction.user.id,
		String(id),
	)
	if (!deleted) {
		throw new AlertNotFoundError("L'alerte n'existe pas ou ne t'appartient pas 😬")
	}
	alertsCache.delete(interaction.guildId)
	await interaction.reply({
		content: "L'alerte a bien été supprimée 👌",
		flags: MessageFlags.Ephemeral,
	})
}
