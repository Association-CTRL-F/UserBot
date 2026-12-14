import type { MessageStep } from '../messages/message_step.ts'
import { spamInspector } from './spam_inspector.ts'

/**
 * Étape anti-spam du pipeline des messages : détecte un même message posté dans plusieurs
 * salons en peu de temps. Renvoie `stop` quand un spam a été détecté (messages supprimés).
 */
export const spamMessageStep: MessageStep = {
	name: 'spam',
	run: async (message, context) =>
		(await spamInspector.inspect(message, context, message.createdTimestamp))
			? 'stop'
			: 'continue',
}
