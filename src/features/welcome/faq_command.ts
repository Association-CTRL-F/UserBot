import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { sendWelcomeText } from './send_welcome_text.ts'

export const faqCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder().setName('faq').setDescription('faq'),
	permission: null,
	execute: (interaction, context) =>
		sendWelcomeText(interaction, context, {
			keys: ['faq_1', 'faq_2'],
			imageName: 'faq.png',
			showUpdatedAt: false,
		}),
})
