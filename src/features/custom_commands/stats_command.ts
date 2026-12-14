import { EmbedBuilder, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { runPaginator } from '../../shared/pagination/run_paginator.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'

const PAGE_SIZE = 5

export const statsCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('stats')
		.setDescription('Affiche les stats')
		.addSubcommand((subcommand) =>
			subcommand.setName('commands').setDescription('Affiche les stats des commandes'),
		),
	permission: null,
	execute: async (interaction, context) => {
		await runDeferredCommand(interaction, { ephemeral: false }, async () => {
			const commands = await new CustomCommandRepository(context.db.userbot).listByUseCount(
				interaction.guildId,
			)
			if (commands.length === 0) {
				throw new CustomCommandNotFoundError("Aucune commande active n'a été créée 😕")
			}
			const ranked = commands.map((command, index) => ({ rank: index + 1, command }))
			await runPaginator({
				interaction,
				items: ranked,
				pageSize: PAGE_SIZE,
				logger: context.logger,
				buildEmbed: (slice) =>
					new EmbedBuilder()
						.setColor('#C27C0E')
						.setTitle('Classement des commandes')
						.setDescription(`**Total : ${commands.length}**`)
						.addFields(
							slice.items.map(({ rank, command }) => ({
								name: `${rank}. ${command.name}`,
								value: `Utilisée ${command.useCount} fois`,
							})),
						),
			})
		})
	},
})
