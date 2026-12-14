import { EmbedBuilder, MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { runPaginator } from '../../shared/pagination/run_paginator.ts'
import { AlertNotFoundError } from './alert_not_found_error.ts'
import { AlertRepository } from './alert_repository.ts'
import { formatAlertField } from './format_alert_field.ts'

const PAGE_SIZE = 5
const TEXT_PREVIEW_LENGTH = 50

/** Liste paginée et éphémère des alertes du membre. */
export async function alertmeView(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const alerts = await new AlertRepository(context.db.userbot).listByUser(
		interaction.guildId,
		interaction.user.id,
	)
	if (alerts.length === 0) {
		throw new AlertNotFoundError("Aucune alerte n'a été créée 😕")
	}
	await interaction.deferReply({ flags: MessageFlags.Ephemeral })
	await runPaginator({
		interaction,
		items: alerts,
		pageSize: PAGE_SIZE,
		logger: context.logger,
		buildEmbed: (slice) =>
			new EmbedBuilder()
				.setColor('#C27C0E')
				.setTitle('Mes alertes')
				.setDescription(`**Total : ${alerts.length}**`)
				.addFields(
					slice.items.map((alert) => ({
						name: `Alerte #${alert.id}`,
						value: `Texte : ${formatAlertField(alert.triggerText, TEXT_PREVIEW_LENGTH)}`,
					})),
				),
	})
}
