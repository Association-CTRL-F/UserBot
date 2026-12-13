import test from 'node:test'
import assert from 'node:assert/strict'
import { TtlMap, TtlSet } from '../src/core/cache.js'

test('TtlMap expire les entrées', async () => {
	const cache = new TtlMap({ cleanupIntervalMs: 5 })
	cache.set('key', 'value', 15)
	assert.equal(cache.get('key'), 'value')
	await new Promise((resolve) => setTimeout(resolve, 30))
	assert.equal(cache.get('key'), undefined)
	cache.stop()
})

test('TtlSet applique une durée de vie', async () => {
	const set = new TtlSet({ cleanupIntervalMs: 5 })
	set.add('message', 15)
	assert.equal(set.has('message'), true)
	await new Promise((resolve) => setTimeout(resolve, 30))
	assert.equal(set.has('message'), false)
	set.stop()
})

test('TtlMap limite sa taille en évincant la plus ancienne entrée', () => {
	const cache = new TtlMap({ maxSize: 2 })
	cache.set('a', 1)
	cache.set('b', 2)
	cache.set('c', 3)
	assert.equal(cache.has('a'), false)
	assert.equal(cache.get('b'), 2)
	assert.equal(cache.get('c'), 3)
	cache.stop()
})
