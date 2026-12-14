import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'
import type { OffTopicVariant } from './off_topic_variant.ts'

export const horsSujetVariant: OffTopicVariant = {
	title: 'Hors-sujet',
	buildDescription: (config) => {
		const blablaChannelId = config.guild.channels.BLABLA_CHANNEL_ID
		if (blablaChannelId === null) {
			throw new MissingConfigurationError("Le salon blabla n'est pas configuré 😕")
		}
		return `Ton message est hors-sujet, merci de veiller à bien respecter les salons du serveur.

• Il n'y a pas d'entraide dans le salon <#${blablaChannelId}>.
• Si tu ne trouves pas le bon salon, tu peux te référer au menu "Salons & Rôles" en haut de la liste des salons afin de choisir tes différents accès.`
	},
	refusalForBot: "Tu ne peux pas déclarer hors-sujet le message d'un bot 😕",
	refusalForSelf: 'Tu ne peux pas définir hors-sujet ton propre message 😕',
	dmBlocked:
		"Hors-sujet non déclaré 😬\nL'utilisateur m'a sûrement bloqué / désactivé les messages provenant du serveur",
	success: 'Hors-sujet déclaré 👌',
}
