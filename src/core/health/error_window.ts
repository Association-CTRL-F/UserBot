export type ErrorWindow = {
	/** Note une erreur à l'instant présent. */
	readonly record: () => void
	/** Nombre d'erreurs notées pendant la fenêtre qui se termine maintenant. */
	readonly count: () => number
}

/** Au-delà, les plus anciennes sont oubliées : la mémoire reste bornée pendant une avalanche. */
const MAX_ENTRIES = 10_000

/** Compte les erreurs sur une fenêtre glissante de `windowMs` millisecondes. */
export function createErrorWindow(windowMs: number, now: () => number = Date.now): ErrorWindow {
	const timestamps: number[] = []

	const prune = (): void => {
		const oldest = now() - windowMs
		const firstKept = timestamps.findIndex((timestamp) => timestamp > oldest)
		timestamps.splice(0, firstKept === -1 ? timestamps.length : firstKept)
	}

	return {
		record: () => {
			timestamps.push(now())
			if (timestamps.length > MAX_ENTRIES) {
				timestamps.splice(0, timestamps.length - MAX_ENTRIES)
			}
		},
		count: () => {
			prune()
			return timestamps.length
		},
	}
}
