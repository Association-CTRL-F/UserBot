import { type Interaction, MessageFlags } from 'discord.js'

/**
 * Vrai quand Discord a déjà décidé qui peut envoyer cette interaction, le bot n'a alors pas à
 * revérifier la permission :
 * - commandes, menus et autocomplétion : Discord applique la permission par défaut et les
 *   réglages du serveur (Intégrations), qui peuvent ouvrir une commande à un rôle sans cette
 *   permission ;
 * - modale ou composant d'un message éphémère : seul le membre à qui ils ont été montrés peut
 *   s'en servir, après être passé par la commande qui les a ouverts.
 * Les boutons et menus des messages publics restent à vérifier par le bot.
 */
export function isGatedByDiscord(interaction: Interaction): boolean {
	if (interaction.isCommand() || interaction.isAutocomplete() || interaction.isModalSubmit()) {
		return true
	}
	return interaction.isMessageComponent() && interaction.message.flags.has(MessageFlags.Ephemeral)
}
