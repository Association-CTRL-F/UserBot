import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

/** `/commands-admin enable` et `disable` : change l'activation d'une commande par son nom. */
export async function commandsAdminSetActive(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
	isActive: boolean,
): Promise<void> {
	const name = interaction.options.getString('nom', true).trim().toLowerCase()
	const repository = new CustomCommandRepository(context.db.userbot)
	const command = await repository.findByName(interaction.guildId, name)
	if (command === null) {
		throw new CustomCommandNotFoundError(`La commande **${name}** n'existe pas 😕`)
	}
	const state = isActive ? 'activée' : 'désactivée'
	if (command.isActive === isActive) {
		await interaction.reply({ content: `La commande **${name}** est déjà ${state} 👌` })
		return
	}
	if (!(await repository.setActive(command.id, isActive, interaction.user.id))) {
		throw new CustomCommandNotFoundError(`La commande **${name}** n'existe plus 😕`)
	}
	await interaction.reply({ content: `La commande **${name}** est maintenant ${state} 👌` })
}
