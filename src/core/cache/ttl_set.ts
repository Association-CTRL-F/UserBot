import { TtlMap } from './ttl_map.ts'

type TtlSetOptions = {
	readonly cleanupIntervalMs?: number
	readonly maxSize?: number
}

/** Ensemble de valeurs à durée de vie, borné en taille. */
export class TtlSet<TValue> {
	readonly #map: TtlMap<TValue, true>

	constructor(options: Readonly<TtlSetOptions> = {}) {
		this.#map = new TtlMap(options)
	}

	get size(): number {
		return this.#map.size
	}

	add(value: TValue, ttlMs?: number): void {
		this.#map.set(value, true, ttlMs)
	}

	has(value: TValue): boolean {
		return this.#map.has(value)
	}

	delete(value: TValue): boolean {
		return this.#map.delete(value)
	}

	clear(): void {
		this.#map.clear()
	}

	stop(): void {
		this.#map.stop()
	}
}
