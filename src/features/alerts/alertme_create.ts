import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { AlertRepository } from './alert_repository.ts'
import { alertsCache } from './alerts_cache.ts'
import { formatAlertField } from './format_alert_field.ts'
import { InvalidAlertError } from './invalid_alert_error.ts'

export async function alertmeCreate(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const text = interaction.options.getString('texte', true).trim().toLowerCase()
	if (text === '') {
		throw new InvalidAlertError("Le texte de l'alerte est vide 😕")
	}
	await new AlertRepository(context.db.userbot).create({
		guildId: interaction.guildId,
		userId: interaction.user.id,
		triggerText: text,
	})
	alertsCache.delete(interaction.guildId)
	await interaction.reply({
		content: `Alerte créée 👌\nTexte : ${formatAlertField(text, 255)}`,
		flags: MessageFlags.Ephemeral,
	})
}
