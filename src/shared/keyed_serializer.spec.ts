import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { KeyedSerializer } from './keyed_serializer.ts'

function pause(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms))
}

describe('KeyedSerializer', () => {
	test('sérialise les tâches de même clé', async () => {
		const serializer = new KeyedSerializer()
		const events: string[] = []
		const first = serializer.run('a', async () => {
			events.push('début 1')
			await pause(20)
			events.push('fin 1')
		})
		const second = serializer.run('a', () => {
			events.push('début 2')
			return Promise.resolve()
		})
		await Promise.all([first, second])
		assert.deepEqual(events, ['début 1', 'fin 1', 'début 2'])
	})

	test('laisse les clés différentes en parallèle', async () => {
		const serializer = new KeyedSerializer()
		const events: string[] = []
		const slow = serializer.run('a', async () => {
			await pause(30)
			events.push('a')
		})
		const fast = serializer.run('b', () => {
			events.push('b')
			return Promise.resolve()
		})
		await Promise.all([slow, fast])
		assert.deepEqual(events, ['b', 'a'])
	})

	test('une erreur ne bloque pas la tâche suivante', async () => {
		const serializer = new KeyedSerializer()
		const failing = serializer.run('a', () => Promise.reject(new Error('échec')))
		const next = serializer.run('a', () => Promise.resolve('ok'))
		await assert.rejects(failing, /échec/)
		assert.equal(await next, 'ok')
	})
})
