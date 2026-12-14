const MAX_ATTEMPTS = 5
const MAX_BACKOFF_MINUTES = 60
const MINUTE_MS = 60_000

export type ReminderRetryPlan =
	| { readonly status: 'dead'; readonly nextAttemptAt: null }
	| { readonly status: 'failed'; readonly nextAttemptAt: Date }

/**
 * Suite à donner à un rappel dont l'envoi a échoué, `attemptsAfterFailure` comptant cet échec :
 * nouvel essai après min(60, 2^n) minutes, abandon (`dead`) au bout de 5 échecs.
 */
export function computeReminderRetry(attemptsAfterFailure: number, now: Date): ReminderRetryPlan {
	if (attemptsAfterFailure >= MAX_ATTEMPTS) {
		return { status: 'dead', nextAttemptAt: null }
	}
	const delayMinutes = Math.min(MAX_BACKOFF_MINUTES, 2 ** attemptsAfterFailure)
	return { status: 'failed', nextAttemptAt: new Date(now.getTime() + delayMinutes * MINUTE_MS) }
}
