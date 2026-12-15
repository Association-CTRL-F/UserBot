import { PermissionFlagsBits } from 'discord.js'
import { defineModal } from '../../app/interactions/define_modal.ts'
import { buildCommandSavedReply } from './build_command_saved_reply.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'
import { parseCustomCommandForm } from './parse_custom_command_form.ts'
import { readCustomCommandForm } from './read_custom_command_form.ts'

/**
 * customId `command-edit:<id>` : la commande est retrouvée par son identifiant, pas par son nom.
 * Son activation ne change pas (`/commands-admin enable` et `disable`).
 */
export const commandEditModal = defineModal({
	kind: 'modal',
	prefix: 'command-edit',
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, args, context) => {
		const [id] = args
		if (id === undefined || !/^\d+$/.test(id)) {
			throw new CustomCommandNotFoundError("La commande à modifier n'a pas été trouvée 😕")
		}
		const fields = parseCustomCommandForm(readCustomCommandForm(interaction.fields))
		const repository = new CustomCommandRepository(context.db.userbot)
		const updated = await repository.update(id, { ...fields, updatedBy: interaction.user.id })
		const command = updated ? await repository.getById(id) : null
		if (command === null) {
			throw new CustomCommandNotFoundError("La commande n'existe plus 😕")
		}
		await interaction.reply(buildCommandSavedReply('modifiée', fields, command.isActive))
	},
})
