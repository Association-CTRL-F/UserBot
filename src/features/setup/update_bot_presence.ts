import { ActivityType } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'

/** Applique au bot connecté la présence de la configuration courante (vide : aucune activité). */
export function updateBotPresence(context: AppContext): void {
	const text = context.config.current.richPresenceText
	context.client.user?.setPresence({
		activities: text === '' ? [] : [{ name: text, type: ActivityType.Playing }],
		status: 'online',
	})
}
