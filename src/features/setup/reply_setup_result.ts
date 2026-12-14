import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'

/** Répond en éphémère, sans aucune mention active. */
export async function replySetupResult(
	interaction: ChatInputCommandInteraction<'cached'>,
	content: string,
): Promise<void> {
	await interaction.reply({
		content,
		flags: MessageFlags.Ephemeral,
		allowedMentions: { parse: [] },
	})
}
