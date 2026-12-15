import type { Logger } from '../logger/logger.ts'
import { withSpan } from '../telemetry/with_span.ts'

export type ScheduledJob<TContext> = {
	readonly name: string
	/** `null` : à chaque passage ; sinon au plus une fois toutes les `everyMs` (le premier passage l'exécute). */
	readonly everyMs: number | null
	readonly run: (context: TContext) => Promise<void>
}

type DurableSchedulerOptions<TContext> = {
	readonly intervalMs: number
	readonly jobs: readonly ScheduledJob<TContext>[]
	readonly logger: Logger
}

export class DurableScheduler<TContext> {
	readonly #options: Readonly<DurableSchedulerOptions<TContext>>
	readonly #lastRunAt = new Map<string, number>()
	#timer: NodeJS.Timeout | null = null
	#started: { readonly context: TContext } | null = null
	#current: Promise<void> | null = null

	constructor(options: Readonly<DurableSchedulerOptions<TContext>>) {
		this.#options = options
	}

	get isRunning(): boolean {
		return this.#timer !== null
	}

	start(context: TContext): void {
		if (this.#timer) {
			return
		}
		this.#started = { context }
		this.#timer = setInterval(() => {
			void this.tick()
		}, this.#options.intervalMs)
		this.#timer.unref()
		void this.tick()
	}

	async stop(): Promise<void> {
		if (this.#timer) {
			clearInterval(this.#timer)
			this.#timer = null
		}
		await this.#current
	}

	/** Les passages ne se chevauchent jamais : un appel concurrent attend le passage en cours. */
	tick(): Promise<void> {
		if (this.#current) {
			return this.#current
		}
		if (!this.#timer || this.#started === null) {
			return Promise.resolve()
		}
		const { context } = this.#started
		const current = withSpan('scheduler.tick', {}, () => this.#runJobs(context)).finally(() => {
			this.#current = null
		})
		this.#current = current
		return current
	}

	async #runJobs(context: TContext): Promise<void> {
		for (const job of this.#options.jobs) {
			const now = Date.now()
			const lastRunAt = this.#lastRunAt.get(job.name)
			if (job.everyMs !== null && lastRunAt !== undefined && now - lastRunAt < job.everyMs) {
				continue
			}
			this.#lastRunAt.set(job.name, now)
			try {
				await withSpan(`job ${job.name}`, { attributes: { 'userbot.job': job.name } }, () =>
					job.run(context),
				)
			} catch (error) {
				this.#options.logger.error({ error, job: job.name }, 'Échec de la tâche planifiée')
			}
		}
	}
}
