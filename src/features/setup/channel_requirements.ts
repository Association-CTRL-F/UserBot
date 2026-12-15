import type { PermissionsString } from 'discord.js'
import type { ChannelSettingKey } from './channel_setting_choices.ts'

/**
 * Permissions dont le bot a besoin dans chaque salon configuré, d'après ce qu'il y fait.
 * Réagir à un message demande aussi `ReadMessageHistory`.
 */
export const CHANNEL_REQUIREMENTS: Readonly<
	Record<ChannelSettingKey, readonly PermissionsString[]>
> = {
	// Logs d'arrivée et de départ, puis réactions de la proposition de bannissement.
	LEAVE_JOIN_CHANNEL_ID: [
		'ViewChannel',
		'SendMessages',
		'EmbedLinks',
		'AddReactions',
		'ReadMessageHistory',
	],
	// Signalements, rapports de spam avec captures et fil pour les images en trop.
	REPORT_CHANNEL_ID: [
		'ViewChannel',
		'SendMessages',
		'EmbedLinks',
		'AttachFiles',
		'CreatePublicThreads',
		'SendMessagesInThreads',
	],
	// Messages supprimés, avec leurs pièces jointes.
	LOGS_MESSAGES_CHANNEL_ID: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'AttachFiles'],
	// Bannissements, avec la preuve jointe.
	LOGS_BANS_CHANNEL_ID: ['ViewChannel', 'SendMessages', 'EmbedLinks', 'AttachFiles'],
	LOGS_ROLES_CHANNEL_ID: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
	// Fil privé ouvert à chaque mute.
	MEDIATION_CHANNEL_ID: ['ViewChannel', 'CreatePrivateThreads', 'SendMessagesInThreads'],
	// Seulement mentionnés dans les formulaires envoyés en message privé.
	CONFIG_CHANNEL_ID: [],
	UPGRADE_CHANNEL_ID: [],
	// Le bot doit y lire les messages (rôle d'arrivée).
	BLABLA_CHANNEL_ID: ['ViewChannel'],
	BP_CHANNEL_ID: ['ViewChannel', 'SendMessages', 'EmbedLinks'],
}
