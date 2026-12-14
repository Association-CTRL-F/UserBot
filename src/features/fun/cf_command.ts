import { randomInt } from 'node:crypto'
import { setTimeout as sleep } from 'node:timers/promises'
import { SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { resolveCoinFlip } from './resolve_coin_flip.ts'

const ANIMATION_STEP_MS = 500

export const cfCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder().setName('cf').setDescription('Coinflip! (pile ou face)'),
	permission: null,
	execute: async (interaction) => {
		await interaction.deferReply()
		await interaction.editReply({ content: 'La pièce tourne.' })
		await sleep(ANIMATION_STEP_MS)
		await interaction.editReply({ content: 'La pièce tourne..' })
		await sleep(ANIMATION_STEP_MS)
		await interaction.editReply({
			content: `La pièce tourne... **${resolveCoinFlip(randomInt(100))}** !`,
		})
	},
})
