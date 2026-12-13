import type { Client } from 'discord.js'
import type { AuditRepository } from '../core/audit/audit_repository.ts'
import type { ConfigStore } from '../core/config/config_store.ts'
import type { Env } from '../core/config/env_schema.ts'
import type { Databases } from '../core/database/create_databases.ts'
import type { Logger } from '../core/logger/logger.ts'
import type { DurableScheduler } from '../core/scheduler/durable_scheduler.ts'
import type { HandlerIndex } from './handler_index.ts'
import type { RuntimeState } from './runtime_state.ts'

export type AppContext = {
	readonly client: Client
	readonly env: Env
	readonly config: ConfigStore
	readonly db: Databases
	readonly logger: Logger
	readonly runtime: RuntimeState
	readonly scheduler: DurableScheduler<AppContext>
	readonly audit: AuditRepository
	readonly handlers: HandlerIndex
	readonly version: string
}
