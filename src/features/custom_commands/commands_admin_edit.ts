import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { buildCustomCommandModal } from './build_custom_command_modal.ts'
import { buildCustomCommandPrefill } from './build_custom_command_prefill.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

/** Ouvre le formulaire de modification ; l'identifiant de la commande voyage dans le customId. */
export async function commandsAdminEdit(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const name = interaction.options.getString('nom', true).trim().toLowerCase()
	const command = await new CustomCommandRepository(context.db.userbot).findByName(
		interaction.guildId,
		name,
	)
	if (command === null) {
		throw new CustomCommandNotFoundError(`La commande **${name}** n'existe pas 😕`)
	}
	await interaction.showModal(
		buildCustomCommandModal({
			customId: buildCustomId('command-edit', command.id),
			title: "Modification d'une commande",
			prefill: buildCustomCommandPrefill(command),
		}),
	)
}
