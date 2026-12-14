import { defineEvent } from '../../app/events/define_event.ts'
import { cleanupTemporaryVoiceChannels } from './cleanup_temporary_voice_channels.ts'

/** Nettoyage des vocaux temporaires au démarrage (listener `clientReady` distinct, une seule fois). */
export const voiceChannelsStartupEvent = defineEvent({
	event: 'clientReady',
	once: true,
	execute: async (context) => {
		await cleanupTemporaryVoiceChannels(context)
	},
})
