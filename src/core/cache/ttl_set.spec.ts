import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { TtlSet } from './ttl_set.ts'

describe('TtlSet', () => {
	test('applique une durée de vie', async () => {
		const set = new TtlSet<string>({ cleanupIntervalMs: 5 })
		set.add('message', 15)
		assert.equal(set.has('message'), true)
		await sleep(30)
		assert.equal(set.has('message'), false)
		set.stop()
	})

	test('limite sa taille', () => {
		const set = new TtlSet<string>({ maxSize: 1 })
		set.add('a')
		set.add('b')
		assert.equal(set.has('a'), false)
		assert.equal(set.has('b'), true)
		assert.equal(set.size, 1)
		set.stop()
	})
})
