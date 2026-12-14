import type { AppContext } from '../../app/app_context.ts'
import { parseDuration } from '../../shared/parse_duration.ts'
import { ScheduledTaskRepository } from '../scheduled_tasks/scheduled_task_repository.ts'
import { computeJoinRoleDueAt } from './compute_join_role_due_at.ts'

/**
 * Planifie le retrait du rôle d'arrivée à `since + TIMEOUT_JOIN`.
 * `replace` : replanifie une tâche existante ; `keep-existing` : ne touche pas une tâche déjà prévue
 * (rattrapage au démarrage, qui ne doit pas avancer une échéance calculée à l'attribution du rôle).
 */
export async function scheduleJoinRoleRemoval(
	context: AppContext,
	userId: string,
	since: Date,
	mode: 'replace' | 'keep-existing' = 'replace',
): Promise<void> {
	const { GUILD_ID, TIMEOUT_JOIN } = context.config.current.guild
	const timeoutMs = parseDuration(TIMEOUT_JOIN)
	if (timeoutMs === null) {
		return
	}
	const repository = new ScheduledTaskRepository(context.db.userbot)
	const task = {
		guildId: GUILD_ID,
		type: 'join_role_removal',
		targetId: userId,
		dueAt: computeJoinRoleDueAt(since, timeoutMs, new Date()),
		payload: {},
	} as const
	if (mode === 'keep-existing') {
		await repository.scheduleIfAbsent(task)
	} else {
		await repository.schedule(task)
	}
}
