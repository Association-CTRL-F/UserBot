import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { readReminderOptions } from './read_reminder_options.ts'
import { ReminderRepository } from './reminder_repository.ts'

export async function remindCreate(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const options = readReminderOptions(interaction)
	const recurrenceSeconds = options.recurrenceSeconds ?? null
	const id = await new ReminderRepository(context.db.userbot).create({
		guildId: interaction.guildId,
		userId: interaction.user.id,
		channelId: interaction.channelId,
		content: options.content,
		dueAt: options.dueAt,
		privateDelivery: options.privateDelivery,
		recurrenceSeconds,
	})
	await interaction.reply({
		content: `Rappel #${id} enregistré pour ${formatDiscordTimestamp(options.dueAt)}${recurrenceSeconds === null ? '' : ' et configuré comme récurrent'}.`,
		flags: options.privateDelivery ? MessageFlags.Ephemeral : undefined,
	})
}
