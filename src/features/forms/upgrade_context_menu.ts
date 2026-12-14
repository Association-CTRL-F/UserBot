import { ContextMenuCommandBuilder, PermissionFlagsBits } from 'discord.js'
import { defineUserContextMenu } from '../../app/interactions/user_context_menu_command.ts'
import { upgradeFormSpec } from './upgrade_form_spec.ts'
import { runFormRequest } from './run_form_request.ts'

export const upgradeContextMenu = defineUserContextMenu({
	kind: 'user-context',
	data: new ContextMenuCommandBuilder().setName(upgradeFormSpec.name),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		await runFormRequest({
			interaction,
			context,
			spec: upgradeFormSpec,
			targetUser: interaction.targetUser,
		})
	},
})
