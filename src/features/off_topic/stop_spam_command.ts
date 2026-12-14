import { ContextMenuCommandBuilder, PermissionFlagsBits } from 'discord.js'
import { defineMessageContextMenu } from '../../app/interactions/message_context_menu_command.ts'
import { stopSpamVariant } from './stop_spam_variant.ts'
import { runOffTopicFlow } from './run_off_topic_flow.ts'

export const stopSpamCommand = defineMessageContextMenu({
	kind: 'message-context',
	data: new ContextMenuCommandBuilder().setName('stop_spam'),
	permission: PermissionFlagsBits.ManageMessages,
	execute: async (interaction, context) => {
		await runOffTopicFlow(interaction, stopSpamVariant, context)
	},
})
