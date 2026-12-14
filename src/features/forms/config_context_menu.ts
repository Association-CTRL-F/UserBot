import { ContextMenuCommandBuilder, PermissionFlagsBits } from 'discord.js'
import { defineUserContextMenu } from '../../app/interactions/user_context_menu_command.ts'
import { configFormSpec } from './config_form_spec.ts'
import { runFormRequest } from './run_form_request.ts'

export const configContextMenu = defineUserContextMenu({
	kind: 'user-context',
	data: new ContextMenuCommandBuilder().setName(configFormSpec.name),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		await runFormRequest({
			interaction,
			context,
			spec: configFormSpec,
			targetUser: interaction.targetUser,
		})
	},
})
