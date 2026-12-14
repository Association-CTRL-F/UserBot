import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { WarningNotFoundError } from './warning_not_found_error.ts'
import { WarningRepository } from './warning_repository.ts'

export async function warnsClear(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const user = interaction.options.getUser('membre', true)
	const deleted = await new WarningRepository(context.db.moderation).deleteByDiscordId(user.id)
	if (deleted === 0) {
		throw new WarningNotFoundError("Ce membre n'a pas d'avertissements 😕")
	}
	await interaction.reply({ content: 'Les avertissements ont bien été supprimés 👌' })
}
