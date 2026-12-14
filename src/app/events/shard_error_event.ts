import { defineEvent } from './define_event.ts'

export const shardErrorEvent = defineEvent({
	event: 'shardError',
	execute: (context, error, shardId) => {
		context.logger.error({ error, shardId }, 'Erreur de connexion à la passerelle Discord')
		return Promise.resolve()
	},
})
