import { EmbedBuilder, MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runPaginator } from '../../shared/pagination/run_paginator.ts'
import { CustomCommandNotFoundError } from './custom_command_not_found_error.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'
import { formatCommandListField } from './format_command_list_field.ts'

const PAGE_SIZE = 5

/** Liste paginée (éphémère) des commandes actives. */
export async function commandsViewList(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const commands = await new CustomCommandRepository(context.db.userbot).listActive(
		interaction.guildId,
	)
	if (commands.length === 0) {
		throw new CustomCommandNotFoundError("Aucune commande active n'a été créée 😕")
	}
	const prefix = context.config.current.guild.COMMANDS_PREFIX
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	await runPaginator({
		interaction,
		items: commands,
		pageSize: PAGE_SIZE,
		logger: context.logger,
		buildEmbed: (slice) =>
			new EmbedBuilder()
				.setColor(0xc27c0e)
				.setTitle('Commandes personnalisées')
				.setDescription(`**Total : ${commands.length}\nPréfixe : \`${prefix}\`**`)
				.addFields(
					slice.items.map((command) =>
						formatCommandListField(command.name, command.content),
					),
				),
	})
}
