import { ContextMenuCommandBuilder, MessageFlags } from 'discord.js'
import { defineMessageContextMenu } from '../../app/interactions/message_context_menu_command.ts'
import { ActionNotAllowedError } from '../../shared/action_not_allowed_error.ts'
import type { MessageReportOutcome } from './message_report_outcome.ts'
import { reportMessage } from './report_message.ts'

const REPLIES: Record<MessageReportOutcome, string> = {
	created: 'Message signalé 👌',
	added: 'Message signalé 👌',
	duplicate: 'Tu as déjà signalé ce message 😕',
	deleted: 'Le message a reçu 4 signalements et a donc été supprimé 👌',
	closed: 'Ce signalement a déjà été traité par le staff 😕',
}

export const signalerCommand = defineMessageContextMenu({
	kind: 'message-context',
	data: new ContextMenuCommandBuilder().setName('signaler'),
	permission: null,
	execute: async (interaction, context) => {
		const message = interaction.targetMessage
		if (message.author.bot) {
			throw new ActionNotAllowedError("Tu ne peux pas signaler le message d'un bot 😕")
		}
		if (message.author.id === interaction.user.id) {
			throw new ActionNotAllowedError('Tu ne peux pas signaler ton propre message 😕')
		}
		await interaction.deferReply({ flags: MessageFlags.Ephemeral })
		const outcome = await reportMessage(
			{ message, reporter: interaction.user, source: 'context_menu' },
			context,
		)
		await interaction.editReply({ content: REPLIES[outcome] })
	},
})
