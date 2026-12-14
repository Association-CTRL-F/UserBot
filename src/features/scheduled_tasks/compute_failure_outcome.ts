export const MAX_TASK_ATTEMPTS = 5
const MAX_BACKOFF_MINUTES = 60
const MINUTE_MS = 60_000

export type FailureOutcome =
	| { readonly status: 'failed'; readonly attempts: number }
	| { readonly status: 'pending'; readonly attempts: number; readonly nextAttemptAt: Date }

/** Après un échec : nouvel essai dans min(60, 2^essais) minutes, abandon définitif au 5e échec. */
export function computeFailureOutcome(previousAttempts: number, now: Date): FailureOutcome {
	const attempts = previousAttempts + 1
	if (attempts >= MAX_TASK_ATTEMPTS) {
		return { status: 'failed', attempts }
	}
	const delayMinutes = Math.min(MAX_BACKOFF_MINUTES, 2 ** attempts)
	return {
		status: 'pending',
		attempts,
		nextAttemptAt: new Date(now.getTime() + delayMinutes * MINUTE_MS),
	}
}
