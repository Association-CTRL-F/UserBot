import type { PermissionsString } from 'discord.js'
import type { ManagerSettingKey } from './manager_setting_choices.ts'

/** Permissions dont le bot a besoin dans chaque salon des listes `managers`. */
export const MANAGER_REQUIREMENTS: Readonly<
	Record<ManagerSettingKey, readonly PermissionsString[]>
> = {
	// Salons d'accueil vocaux : le bot crée un vocal à côté et y déplace le membre.
	VOICE_MANAGER_CHANNELS_IDS: ['ViewChannel', 'ManageChannels', 'MoveMembers'],
	// Simple liste d'exclusion des logs : rien à faire dans ces salons.
	NOLOGS_MANAGER_CHANNELS_IDS: [],
	// Le bot supprime les messages texte et poste un avertissement éphémère.
	NOTEXT_MANAGER_CHANNELS_IDS: ['ViewChannel', 'SendMessages', 'ManageMessages'],
	// Le bot réagit 💬 puis ouvre un fil sous le message.
	THREADS_MANAGER_CHANNELS_IDS: [
		'ViewChannel',
		'AddReactions',
		'ReadMessageHistory',
		'CreatePublicThreads',
	],
}
