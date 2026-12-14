import { MessageFlags } from 'discord.js'
import type { CommandInteraction } from 'discord.js'

type DeferOptions = {
	readonly ephemeral: boolean
}

/**
 * Diffère la réponse puis exécute la commande. Si elle échoue, la réponse « réfléchit… » est
 * supprimée avant de relancer l'erreur : le routeur répond alors lui-même en éphémère, sans
 * laisser un message vide dans le salon. La tâche ne doit donc rien lever après avoir publié
 * son compte rendu.
 */
export async function runDeferredCommand(
	interaction: CommandInteraction<'cached'>,
	options: Readonly<DeferOptions>,
	task: () => Promise<void>,
): Promise<void> {
	await interaction.deferReply(options.ephemeral ? { flags: MessageFlags.Ephemeral } : {})
	try {
		await task()
	} catch (error) {
		await interaction.deleteReply().catch(() => null)
		throw error
	}
}
