import type { MessageStep } from '../messages/message_step.ts'
import { sanitizeMemberNickname } from './sanitize_member_nickname.ts'

/** Corrige le pseudo de l'auteur s'il contient des caractères interdits. */
export const usernameMessageStep: MessageStep = {
	name: 'username',
	run: async (message, context) => {
		if (message.member !== null) {
			await sanitizeMemberNickname(message.member, context)
		}
		return 'continue'
	},
}
