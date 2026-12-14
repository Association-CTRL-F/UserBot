import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { WarningNotFoundError } from './warning_not_found_error.ts'
import { WarningNotOwnedError } from './warning_not_owned_error.ts'
import { WarningRepository } from './warning_repository.ts'

export async function warnsEdit(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = interaction.options.getInteger('id', true)
	const reason = interaction.options.getString('raison', true).trim()
	const repository = new WarningRepository(context.db.moderation)

	const warning = await repository.findById(id)
	if (warning === null) {
		throw new WarningNotFoundError("L'avertissement n'existe pas 😬")
	}
	if (warning.executorId !== interaction.user.id) {
		throw new WarningNotOwnedError("L'avertissement ne t'appartient pas 😬")
	}
	if (!(await repository.updateReason(id, reason))) {
		throw new WarningNotFoundError("L'avertissement n'existe plus 😬")
	}
	await interaction.reply({ content: "L'avertissement a bien été modifié 👌" })
}
