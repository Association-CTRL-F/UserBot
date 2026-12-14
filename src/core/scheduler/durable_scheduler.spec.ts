import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { createLogger } from '../logger/logger.ts'
import { DurableScheduler } from './durable_scheduler.ts'
import type { ScheduledJob } from './durable_scheduler.ts'

const logger = createLogger({ level: 'fatal', pretty: false })

function createJob(
	name: string,
	run: () => Promise<void>,
	everyMs: number | null = null,
): ScheduledJob<null> {
	return { name, everyMs, run }
}

function createScheduler(jobs: readonly ScheduledJob<null>[]): DurableScheduler<null> {
	return new DurableScheduler({ intervalMs: 3_600_000, jobs, logger })
}

describe('DurableScheduler', () => {
	test('les passages ne se chevauchent pas', async () => {
		let active = 0
		let maxActive = 0
		const scheduler = createScheduler([
			createJob('lent', async () => {
				active += 1
				maxActive = Math.max(maxActive, active)
				await sleep(20)
				active -= 1
			}),
		])
		scheduler.start(null)
		await Promise.all([scheduler.tick(), scheduler.tick()])
		await scheduler.stop()
		assert.equal(maxActive, 1)
	})

	test("une tâche qui échoue n'empêche pas la suivante", async () => {
		let secondRan = false
		const scheduler = createScheduler([
			createJob('cassee', () => Promise.reject(new TypeError('boum'))),
			createJob('suivante', () => {
				secondRan = true
				return Promise.resolve()
			}),
		])
		scheduler.start(null)
		await scheduler.tick()
		await scheduler.stop()
		assert.equal(secondRan, true)
	})

	test('respecte everyMs : exécute au premier passage puis attend', async () => {
		let runs = 0
		const scheduler = createScheduler([
			createJob(
				'quotidienne',
				() => {
					runs += 1
					return Promise.resolve()
				},
				60_000,
			),
		])
		scheduler.start(null)
		await scheduler.tick()
		await scheduler.tick()
		await scheduler.stop()
		assert.equal(runs, 1)
	})

	test('stop attend la fin du passage en cours et arrête le scheduler', async () => {
		let finished = false
		const scheduler = createScheduler([
			createJob('long', async () => {
				await sleep(30)
				finished = true
			}),
		])
		scheduler.start(null)
		assert.equal(scheduler.isRunning, true)
		await scheduler.stop()
		assert.equal(finished, true)
		assert.equal(scheduler.isRunning, false)
	})
})
