import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'

export const pingCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('ping')
		.setDescription("Donne le ping de l'API ainsi que du bot"),
	permission: null,
	execute: async (interaction, context) => {
		const replyStart = Date.now()
		await interaction.reply({ content: '🏓 Pong ?' })
		const replyLatency = Date.now() - replyStart

		const editStart = Date.now()
		await interaction.editReply({ content: '🏓 Pong ?' })
		const editLatency = Date.now() - editStart

		await interaction.editReply({
			content: `Temps de réponse : **${replyLatency} ms**\nModification d'un message : **${editLatency} ms**\nRéponse API : **${context.client.ws.ping} ms**`,
		})
	},
})
