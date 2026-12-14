import { randomInt } from 'node:crypto'
import { AttachmentBuilder, EmbedBuilder, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { resolveDiceRoll } from './resolve_dice_roll.ts'

const IMAGES_DIRECTORY = 'config/commands/de'

export const deCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder().setName('dé').setDescription('Lancer de dé'),
	permission: null,
	execute: async (interaction) => {
		await interaction.deferReply()
		const roll = resolveDiceRoll(randomInt(1, 7), randomInt(100))
		const imageName = roll.kind === 'surprise' ? 'rgb.png' : `${roll.face}.png`

		const embed = new EmbedBuilder()
			.setTitle('Lancer de dé')
			.setThumbnail(`attachment://${imageName}`)
		if (roll.kind === 'surprise') {
			embed.setColor(0x1abc9c).setDescription('**SURPRISE**')
		} else {
			embed.setColor(0xc27c0e).setDescription(`Tu es tombé sur **${roll.face}**`)
		}
		await interaction.editReply({
			embeds: [embed],
			files: [new AttachmentBuilder(`${IMAGES_DIRECTORY}/${imageName}`, { name: imageName })],
		})
	},
})
