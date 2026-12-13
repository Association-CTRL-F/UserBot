export class TtlMap {
	#map = new Map()
	#timer
	#maxSize

	constructor({ cleanupIntervalMs = 60_000, maxSize = 10_000 } = {}) {
		this.#maxSize = maxSize
		this.#timer = setInterval(() => this.cleanup(), cleanupIntervalMs)
		this.#timer.unref?.()
	}

	set(key, value, ttlMs = 300_000) {
		this.cleanup()
		if (!this.#map.has(key) && this.#map.size >= this.#maxSize) {
			const oldestKey = this.#map.keys().next().value
			if (oldestKey !== undefined) this.#map.delete(oldestKey)
		}
		this.#map.delete(key)
		this.#map.set(key, { value, expiresAt: Date.now() + ttlMs })
		return this
	}

	get(key) {
		const entry = this.#map.get(key)
		if (!entry) return undefined
		if (entry.expiresAt <= Date.now()) {
			this.#map.delete(key)
			return undefined
		}
		return entry.value
	}

	has(key) {
		return this.get(key) !== undefined
	}

	delete(key) {
		return this.#map.delete(key)
	}

	clear() {
		this.#map.clear()
	}

	cleanup() {
		const now = Date.now()
		for (const [key, entry] of this.#map) {
			if (entry.expiresAt <= now) this.#map.delete(key)
		}
	}

	stop() {
		clearInterval(this.#timer)
		this.clear()
	}

	get size() {
		this.cleanup()
		return this.#map.size
	}
}

export class TtlSet {
	#map
	constructor(options) {
		this.#map = new TtlMap(options)
	}
	add(value, ttlMs) {
		this.#map.set(value, true, ttlMs)
		return this
	}
	has(value) {
		return this.#map.has(value)
	}
	delete(value) {
		return this.#map.delete(value)
	}
	clear() {
		this.#map.clear()
	}
	stop() {
		this.#map.stop()
	}
	get size() {
		return this.#map.size
	}
}
