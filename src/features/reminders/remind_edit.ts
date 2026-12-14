import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { readReminderOptions } from './read_reminder_options.ts'
import { ReminderNotFoundError } from './reminder_not_found_error.ts'
import { ReminderRepository } from './reminder_repository.ts'

export async function remindEdit(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const id = String(interaction.options.getInteger('id', true))
	const options = readReminderOptions(interaction)
	const updated = await new ReminderRepository(context.db.userbot).updateOwned({
		id,
		guildId: interaction.guildId,
		userId: interaction.user.id,
		channelId: interaction.channelId,
		content: options.content,
		dueAt: options.dueAt,
		privateDelivery: options.privateDelivery,
		recurrenceSeconds: options.recurrenceSeconds,
	})
	if (!updated) {
		throw new ReminderNotFoundError(
			"Ce rappel n'existe pas, ne t'appartient pas ou n'est plus modifiable.",
		)
	}
	const recurrenceNote =
		options.recurrenceSeconds === undefined
			? ''
			: options.recurrenceSeconds === null
				? ' sans répétition'
				: ' et configuré comme récurrent'
	await interaction.reply({
		content: `Rappel #${id} enregistré pour ${formatDiscordTimestamp(options.dueAt)}${recurrenceNote}.`,
		flags: options.privateDelivery ? MessageFlags.Ephemeral : undefined,
	})
}
