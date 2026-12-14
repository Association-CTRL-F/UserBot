import { defineEvent } from '../../app/events/define_event.ts'
import { handleVoiceJoin } from './handle_voice_join.ts'
import { handleVoiceLeave } from './handle_voice_leave.ts'

export const voiceStateUpdateEvent = defineEvent({
	event: 'voiceStateUpdate',
	execute: async (context, oldState, newState) => {
		// On ne garde que les changements de salon, pas les changements d'état (micro, caméra…).
		if (
			oldState.channelId === newState.channelId ||
			newState.guild.id !== context.config.current.guild.GUILD_ID
		) {
			return
		}
		try {
			await handleVoiceLeave(oldState, context)
		} catch (error) {
			context.logger.error({ error, userId: oldState.id }, 'Échec du départ du vocal')
		}
		await handleVoiceJoin(newState, context)
	},
})
