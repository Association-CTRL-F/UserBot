/** Préfixe des customIds des boutons du rapport de spam. */
export const SPAM_ACTION_PREFIX = 'spam-action'

export const SPAM_ACTIONS = ['ban', 'lift', 'keep'] as const

export type SpamAction = (typeof SPAM_ACTIONS)[number]

export function parseSpamAction(value: string | undefined): SpamAction | null {
	return SPAM_ACTIONS.find((action) => action === value) ?? null
}
