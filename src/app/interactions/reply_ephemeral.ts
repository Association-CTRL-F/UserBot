import { MessageFlags } from 'discord.js'
import type { Interaction } from 'discord.js'

/** Répond (ou relance si déjà répondu / différé) en message éphémère. Sans effet si non répondable. */
export async function replyEphemeral(interaction: Interaction, content: string): Promise<void> {
	if (!interaction.isRepliable()) {
		return
	}
	const payload = { content, flags: MessageFlags.Ephemeral } as const
	if (interaction.deferred || interaction.replied) {
		await interaction.followUp(payload)
	} else {
		await interaction.reply(payload)
	}
}
