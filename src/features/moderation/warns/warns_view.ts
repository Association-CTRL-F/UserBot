import { EmbedBuilder } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { runPaginator } from '../../../shared/pagination/run_paginator.ts'
import { runDeferredCommand } from '../run_deferred_command.ts'
import { formatWarningField } from './format_warning_field.ts'
import { WarningNotFoundError } from './warning_not_found_error.ts'
import { WarningRepository } from './warning_repository.ts'

const PAGE_SIZE = 5

export async function warnsView(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const user = interaction.options.getUser('membre', true)
	await runDeferredCommand(interaction, { ephemeral: false }, async () => {
		const warnings = await new WarningRepository(context.db.moderation).listByDiscordId(user.id)
		if (warnings.length === 0) {
			throw new WarningNotFoundError(
				"Aucun avertissement n'a été créé pour cet utilisateur 😕",
			)
		}
		const member = await interaction.guild.members.fetch(user.id).catch(() => null)
		const title = member
			? `Avertissements de ${member.displayName} (ID : ${user.id})`
			: `Avertissements de l'ID ${user.id}`

		await runPaginator({
			interaction,
			items: warnings,
			pageSize: PAGE_SIZE,
			logger: context.logger,
			buildEmbed: (slice) =>
				new EmbedBuilder()
					.setColor('#C27C0E')
					.setTitle(title)
					.setDescription(`**Total : ${warnings.length}**`)
					.addFields(slice.items.map(formatWarningField)),
		})
	})
}
