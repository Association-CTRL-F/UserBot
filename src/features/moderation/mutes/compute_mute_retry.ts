const MAX_ATTEMPTS = 5
const MAX_BACKOFF_MINUTES = 60
const MINUTE_MS = 60_000

export type MuteRetryPlan =
	| { readonly status: 'failed'; readonly nextAttemptAt: null }
	| { readonly status: 'active'; readonly nextAttemptAt: Date }

/**
 * Suite à donner à un mute dont la levée a échoué, `attemptsAfterFailure` comptant cet échec :
 * nouvel essai après min(60, 2^n) minutes, abandon (`failed`) au bout de 5 échecs.
 */
export function computeMuteRetry(attemptsAfterFailure: number, now: Date): MuteRetryPlan {
	if (attemptsAfterFailure >= MAX_ATTEMPTS) {
		return { status: 'failed', nextAttemptAt: null }
	}
	const delayMinutes = Math.min(MAX_BACKOFF_MINUTES, 2 ** attemptsAfterFailure)
	return { status: 'active', nextAttemptAt: new Date(now.getTime() + delayMinutes * MINUTE_MS) }
}
