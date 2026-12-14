import { MessageFlags } from 'discord.js'
import type { Interaction } from 'discord.js'

/**
 * Répond en message éphémère. Si une commande a différé sa réponse sans l'envoyer, la réponse
 * « réfléchit… » est supprimée avant la relance éphémère, pour ne pas rester bloquée à l'écran.
 * Jamais pour un composant : sa « réponse » différée est le message qui porte le composant.
 * Sans effet si l'interaction n'est pas répondable.
 */
export async function replyEphemeral(interaction: Interaction, content: string): Promise<void> {
	if (!interaction.isRepliable()) {
		return
	}
	const payload = { content, flags: MessageFlags.Ephemeral } as const
	if (!interaction.deferred && !interaction.replied) {
		await interaction.reply(payload)
		return
	}
	if (interaction.isCommand() && interaction.deferred && !interaction.replied) {
		await interaction.deleteReply().catch(() => undefined)
	}
	await interaction.followUp(payload)
}
