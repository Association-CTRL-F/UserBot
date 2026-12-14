import { ContextMenuCommandBuilder, PermissionFlagsBits } from 'discord.js'
import { defineMessageContextMenu } from '../../app/interactions/message_context_menu_command.ts'
import { horsSujetVariant } from './hors_sujet_variant.ts'
import { runOffTopicFlow } from './run_off_topic_flow.ts'

export const horsSujetCommand = defineMessageContextMenu({
	kind: 'message-context',
	data: new ContextMenuCommandBuilder().setName('hors_sujet'),
	permission: PermissionFlagsBits.ManageMessages,
	execute: async (interaction, context) => {
		await runOffTopicFlow(interaction, horsSujetVariant, context)
	},
})
