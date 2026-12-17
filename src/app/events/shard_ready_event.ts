import { updateBotPresence } from '../../shared/update_bot_presence.ts'
import { defineEvent } from './define_event.ts'

/**
 * Applique la présence configurée à chaque identification d'un shard : au démarrage, mais aussi
 * quand Discord invalide la session. discord.js se ré-identifie alors avec la présence fixée à la
 * création du client (aucune) et ne renvoie pas celle posée par `setPresence`. Une simple reprise
 * de session conserve la présence et n'émet pas cet évènement.
 */
export const shardReadyEvent = defineEvent({
	event: 'shardReady',
	execute: (context, shardId) => {
		updateBotPresence(context)
		context.logger.info({ shardId }, 'Shard Discord identifié : présence appliquée')
		return Promise.resolve()
	},
})
