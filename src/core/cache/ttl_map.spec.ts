import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { TtlMap } from './ttl_map.ts'

describe('TtlMap', () => {
	test('expire les entrées', async () => {
		const cache = new TtlMap<string, string>({ cleanupIntervalMs: 5 })
		cache.set('key', 'value', 15)
		assert.equal(cache.get('key'), 'value')
		await sleep(30)
		assert.equal(cache.get('key'), undefined)
		cache.stop()
	})

	test('évince la plus ancienne entrée quand la taille maximale est atteinte', () => {
		const cache = new TtlMap<string, number>({ maxSize: 2 })
		cache.set('a', 1)
		cache.set('b', 2)
		cache.set('c', 3)
		assert.equal(cache.has('a'), false)
		assert.equal(cache.get('b'), 2)
		assert.equal(cache.get('c'), 3)
		cache.stop()
	})

	test('has distingue une valeur falsy stockée', () => {
		const cache = new TtlMap<string, number>()
		cache.set('zero', 0)
		assert.equal(cache.has('zero'), true)
		cache.stop()
	})

	test('delete et clear retirent les entrées', () => {
		const cache = new TtlMap<string, number>()
		cache.set('a', 1)
		cache.set('b', 2)
		assert.equal(cache.delete('a'), true)
		assert.equal(cache.size, 1)
		cache.clear()
		assert.equal(cache.size, 0)
		cache.stop()
	})
})
