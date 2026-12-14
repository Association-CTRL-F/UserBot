import { createAlertsMessageStep } from '../alerts/alerts_message_step.ts'
import { autoThreadMessageStep } from '../channels/auto_thread_message_step.ts'
import { notextMessageStep } from '../channels/notext_message_step.ts'
import { createCustomCommandMessageStep } from '../custom_commands/custom_command_message_step.ts'
import { mentionGreetingMessageStep } from '../greetings/mention_greeting_message_step.ts'
import { joinRoleMessageStep } from '../onboarding/join_role_message_step.ts'
import { quotesMessageStep } from '../quotes/quotes_message_step.ts'
import { createSpamMessageStep } from '../spam/create_spam_message_step.ts'
import { usernameMessageStep } from '../usernames/username_message_step.ts'
import type { MessageStep } from './message_step.ts'

/**
 * Ordre du pipeline des nouveaux messages. L'ordre compte : l'anti-spam passe en premier,
 * une étape qui supprime ou consomme le message arrête la suite.
 */
export const messageSteps: readonly MessageStep[] = [
	createSpamMessageStep(),
	usernameMessageStep,
	joinRoleMessageStep,
	notextMessageStep,
	autoThreadMessageStep,
	createCustomCommandMessageStep(),
	createAlertsMessageStep(),
	mentionGreetingMessageStep,
	quotesMessageStep,
]
