import type { Kysely } from 'kysely'
import type { UserbotDatabase } from '../../core/database/userbot_database.ts'
import type { StuckCount } from './stuck_count.ts'

async function countRows(
	label: string,
	query: Promise<{ readonly total: string | number | bigint }>,
): Promise<StuckCount> {
	const row = await query
	return { label, count: Number(row.total) }
}

/** Compte les rappels, mutes, tâches et concours restés en échec dans la base userbot. */
export async function countStuckItems(db: Kysely<UserbotDatabase>): Promise<readonly StuckCount[]> {
	return Promise.all([
		countRows(
			'Rappels en échec (failed)',
			db
				.selectFrom('reminders')
				.select((eb) => eb.fn.countAll().as('total'))
				.where('status', '=', 'failed')
				.executeTakeFirstOrThrow(),
		),
		countRows(
			'Rappels abandonnés (dead)',
			db
				.selectFrom('reminders')
				.select((eb) => eb.fn.countAll().as('total'))
				.where('status', '=', 'dead')
				.executeTakeFirstOrThrow(),
		),
		countRows(
			'Mutes en échec (failed)',
			db
				.selectFrom('moderation_mutes')
				.select((eb) => eb.fn.countAll().as('total'))
				.where('status', '=', 'failed')
				.executeTakeFirstOrThrow(),
		),
		countRows(
			'Tâches planifiées en échec (failed)',
			db
				.selectFrom('scheduled_tasks')
				.select((eb) => eb.fn.countAll().as('total'))
				.where('status', '=', 'failed')
				.executeTakeFirstOrThrow(),
		),
		countRows(
			'Concours en échec (failed)',
			db
				.selectFrom('giveaways')
				.select((eb) => eb.fn.countAll().as('total'))
				.where('status', '=', 'failed')
				.executeTakeFirstOrThrow(),
		),
	])
}
