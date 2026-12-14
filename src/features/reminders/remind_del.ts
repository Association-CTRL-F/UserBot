import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { ReminderNotFoundError } from './reminder_not_found_error.ts'
import { ReminderRepository } from './reminder_repository.ts'

export async function remindDel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const deleted = await new ReminderRepository(context.db.userbot).deleteOwned(
		id,
		interaction.guildId,
		interaction.user.id,
	)
	if (!deleted) {
		throw new ReminderNotFoundError("Ce rappel n'existe pas ou ne t'appartient pas.")
	}
	await interaction.reply({ content: 'Rappel supprimé.', flags: MessageFlags.Ephemeral })
}
