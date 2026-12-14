import { EmbedBuilder, MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runPaginator } from '../../shared/pagination/run_paginator.ts'
import { formatReminderField } from './format_reminder_field.ts'
import { ReminderRepository } from './reminder_repository.ts'

const PAGE_SIZE = 5

export async function remindView(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const reminders = await new ReminderRepository(context.db.userbot).listByUser(
		interaction.guildId,
		interaction.user.id,
	)
	if (reminders.length === 0) {
		await interaction.reply({
			content: "Tu n'as aucun rappel actif.",
			flags: MessageFlags.Ephemeral,
		})
		return
	}
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	await runPaginator({
		interaction,
		items: reminders,
		pageSize: PAGE_SIZE,
		logger: context.logger,
		buildEmbed: (slice) =>
			new EmbedBuilder()
				.setColor('#C27C0E')
				.setTitle('Mes rappels')
				.addFields(slice.items.map(formatReminderField)),
	})
}
