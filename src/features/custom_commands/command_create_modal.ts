import { PermissionFlagsBits } from 'discord.js'
import { defineModal } from '../../app/interactions/define_modal.ts'
import { buildCommandSavedReply } from './build_command_saved_reply.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'
import { parseCustomCommandForm } from './parse_custom_command_form.ts'
import { readCustomCommandForm } from './read_custom_command_form.ts'

/** Une nouvelle commande est active dès sa création. */
export const commandCreateModal = defineModal({
	kind: 'modal',
	prefix: 'command-create',
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, _args, context) => {
		const fields = parseCustomCommandForm(readCustomCommandForm(interaction.fields))
		await new CustomCommandRepository(context.db.userbot).create({
			...fields,
			guildId: interaction.guildId,
			createdBy: interaction.user.id,
			isActive: true,
		})
		await interaction.reply(buildCommandSavedReply('créée', fields, true))
	},
})
