import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { sendWelcomeText } from './send_welcome_text.ts'

export const bvnCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder().setName('bvn').setDescription('Envoie le message de bienvenue'),
	permission: null,
	execute: (interaction, context) =>
		sendWelcomeText(interaction, context, {
			keys: ['bvn'],
			imageName: 'bvn.png',
			showUpdatedAt: false,
		}),
})
