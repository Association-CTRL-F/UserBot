import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { liftTimeoutBeforeBan } from './lift_timeout_before_ban.ts'
import type { TimeoutTarget } from './lift_timeout_before_ban.ts'

const NOW = 1_000_000

type FakeMember = TimeoutTarget & { readonly calls: (number | null)[] }

function buildMember(overrides: Partial<TimeoutTarget> = {}): FakeMember {
	const calls: (number | null)[] = []
	return {
		communicationDisabledUntilTimestamp: NOW + 60_000,
		moderatable: true,
		timeout: (duration) => {
			calls.push(duration)
			return Promise.resolve()
		},
		...overrides,
		calls,
	}
}

describe('liftTimeoutBeforeBan', () => {
	test('lève un timeout en cours avant le ban', async () => {
		const member = buildMember()
		await liftTimeoutBeforeBan(member, () => NOW)
		assert.deepEqual(member.calls, [null])
	})

	test('rétablit le temps restant si le ban échoue', async () => {
		const member = buildMember()
		let clock = NOW
		const restore = await liftTimeoutBeforeBan(member, () => clock)
		clock = NOW + 15_000
		await restore()
		assert.deepEqual(member.calls, [null, 45_000])
	})

	test("ne rétablit rien si l'échéance est passée entre-temps", async () => {
		const member = buildMember()
		let clock = NOW
		const restore = await liftTimeoutBeforeBan(member, () => clock)
		clock = NOW + 120_000
		await restore()
		assert.deepEqual(member.calls, [null])
	})

	test('ne fait rien sans timeout, avec un timeout échu, ou hors de portée du bot', async () => {
		const cases = [
			buildMember({ communicationDisabledUntilTimestamp: null }),
			buildMember({ communicationDisabledUntilTimestamp: NOW - 1 }),
			buildMember({ moderatable: false }),
		]
		for (const member of cases) {
			const restore = await liftTimeoutBeforeBan(member, () => NOW)
			await restore()
			assert.deepEqual(member.calls, [])
		}
	})

	test("ne fait rien pour un utilisateur qui n'est plus membre", async () => {
		const restore = await liftTimeoutBeforeBan(null, () => NOW)
		await restore()
	})
})
