import { defineEvent } from './define_event.ts'

export const clientErrorEvent = defineEvent({
	event: 'error',
	execute: (context, error) => {
		context.logger.error({ error }, 'Erreur du client Discord')
		return Promise.resolve()
	},
})
