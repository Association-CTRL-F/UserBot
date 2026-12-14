import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { WarningNotFoundError } from './warning_not_found_error.ts'
import { WarningRepository } from './warning_repository.ts'

export async function warnsDel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = interaction.options.getInteger('id', true)
	if (!(await new WarningRepository(context.db.moderation).deleteById(id))) {
		throw new WarningNotFoundError("L'avertissement n'existe pas 😬")
	}
	await interaction.reply({ content: "L'avertissement a bien été supprimé 👌" })
}
