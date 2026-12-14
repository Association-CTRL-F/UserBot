import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

export async function commandsAdminDel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const name = interaction.options.getString('nom', true).trim().toLowerCase()
	const repository = new CustomCommandRepository(context.db.userbot)
	const command = await repository.findByName(interaction.guildId, name)
	if (command === null || !(await repository.delete(command.id))) {
		throw new CustomCommandNotFoundError(`La commande **${name}** n'existe pas 😕`)
	}
	await interaction.reply({ content: `La commande **${name}** a bien été supprimée 👌` })
}
