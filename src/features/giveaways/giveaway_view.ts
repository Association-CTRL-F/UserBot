import { EmbedBuilder, MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runPaginator } from '../../shared/pagination/run_paginator.ts'
import { formatGiveawayLine } from './format_giveaway_line.ts'
import { GiveawayRepository } from './giveaway_repository.ts'

const PAGE_SIZE = 10

export async function giveawayView(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const giveaways = await new GiveawayRepository(context.db.userbot).list(interaction.guildId)
	if (giveaways.length === 0) {
		await interaction.reply({
			content: 'Aucun giveaway enregistré.',
			flags: MessageFlags.Ephemeral,
		})
		return
	}
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	await runPaginator({
		interaction,
		items: giveaways,
		pageSize: PAGE_SIZE,
		logger: context.logger,
		buildEmbed: (slice) =>
			new EmbedBuilder()
				.setTitle('Giveaways')
				.setColor('#BB2528')
				.setDescription(slice.items.map(formatGiveawayLine).join('\n')),
	})
}
