type TtlMapOptions = {
	readonly cleanupIntervalMs?: number
	readonly maxSize?: number
}

type TtlEntry<TValue> = {
	readonly value: TValue
	readonly expiresAt: number
}

const DEFAULT_TTL_MS = 300_000

/** Cache clé/valeur à durée de vie, borné en taille. Volontairement différent de `Map`. */
export class TtlMap<TKey, TValue> {
	readonly #entries = new Map<TKey, TtlEntry<TValue>>()
	readonly #timer: NodeJS.Timeout
	readonly #maxSize: number

	constructor(options: Readonly<TtlMapOptions> = {}) {
		this.#maxSize = options.maxSize ?? 10_000
		this.#timer = setInterval(() => {
			this.cleanup()
		}, options.cleanupIntervalMs ?? 60_000)
		this.#timer.unref()
	}

	get size(): number {
		this.cleanup()
		return this.#entries.size
	}

	set(key: TKey, value: TValue, ttlMs: number = DEFAULT_TTL_MS): void {
		this.cleanup()
		if (!this.#entries.has(key) && this.#entries.size >= this.#maxSize) {
			const oldest = this.#entries.keys().next()
			if (!oldest.done) {
				this.#entries.delete(oldest.value)
			}
		}
		this.#entries.delete(key)
		this.#entries.set(key, { value, expiresAt: Date.now() + ttlMs })
	}

	get(key: TKey): TValue | undefined {
		const entry = this.#entries.get(key)
		if (!entry) {
			return undefined
		}
		if (entry.expiresAt <= Date.now()) {
			this.#entries.delete(key)
			return undefined
		}
		return entry.value
	}

	has(key: TKey): boolean {
		const entry = this.#entries.get(key)
		return entry !== undefined && entry.expiresAt > Date.now()
	}

	delete(key: TKey): boolean {
		return this.#entries.delete(key)
	}

	clear(): void {
		this.#entries.clear()
	}

	cleanup(): void {
		const now = Date.now()
		for (const [key, entry] of this.#entries) {
			if (entry.expiresAt <= now) {
				this.#entries.delete(key)
			}
		}
	}

	/** Arrête le nettoyage périodique et vide le cache. */
	stop(): void {
		clearInterval(this.#timer)
		this.clear()
	}
}
