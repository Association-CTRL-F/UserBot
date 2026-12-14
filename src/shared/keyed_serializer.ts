/**
 * Exécute les tâches de même clé les unes après les autres (instance unique du bot : aucun
 * verrou distribué). Les clés différentes restent parallèles ; une tâche en échec ne bloque pas la suivante.
 */
export class KeyedSerializer {
	readonly #tails = new Map<string, Promise<void>>()

	async run<TResult>(key: string, task: () => Promise<TResult>): Promise<TResult> {
		const previous = this.#tails.get(key) ?? Promise.resolve()
		const result = previous.then(task)
		const tail = result.then(
			() => undefined,
			() => undefined,
		)
		this.#tails.set(key, tail)
		try {
			return await result
		} finally {
			if (this.#tails.get(key) === tail) {
				this.#tails.delete(key)
			}
		}
	}
}
