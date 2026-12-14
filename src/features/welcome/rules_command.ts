import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { sendWelcomeText } from './send_welcome_text.ts'

export const rulesCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder().setName('rules').setDescription('rules'),
	permission: null,
	execute: (interaction, context) =>
		sendWelcomeText(interaction, context, {
			keys: ['rules_1', 'rules_2', 'rules_3', 'rules_4'],
			imageName: 'rules.png',
			showUpdatedAt: true,
		}),
})
