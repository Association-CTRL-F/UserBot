export type ErrorHealth = {
	readonly httpStatus: 200 | 503
	readonly body: {
		readonly status: 'ok' | 'too_many_errors'
		readonly errors: number
		readonly threshold: number
		readonly windowMinutes: number
	}
}

/**
 * Réponse de `/health/errors` : 503 dès que le nombre d'erreurs loguées sur la fenêtre atteint
 * le seuil, pour qu'une sonde externe (Uptime Kuma) prévienne. Elle repasse à 200 d'elle-même
 * quand la fenêtre glisse.
 */
export function describeErrorHealth(
	errors: number,
	threshold: number,
	windowMinutes: number,
): ErrorHealth {
	const healthy = errors < threshold
	return {
		httpStatus: healthy ? 200 : 503,
		body: { status: healthy ? 'ok' : 'too_many_errors', errors, threshold, windowMinutes },
	}
}
