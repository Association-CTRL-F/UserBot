import { defineScheduledTaskHandler } from '../scheduled_tasks/define_scheduled_task_handler.ts'
import { fetchMemberOrNull } from '../../shared/fetch_member_or_null.ts'
import { isUnknownMemberError } from './is_unknown_member_error.ts'
import { joinRoleRemovalPayloadSchema } from './join_role_removal_payload_schema.ts'

/** Fin du rôle d'arrivée : le retire si le membre est encore là (un départ n'est pas une erreur). */
export const joinRoleRemovalTaskHandler = defineScheduledTaskHandler({
	type: 'join_role_removal',
	payloadSchema: joinRoleRemovalPayloadSchema,
	run: async (task, _payload, context) => {
		const joinRoleId = context.config.current.guild.roles.JOIN_ROLE_ID
		const guild = context.client.guilds.cache.get(task.guildId)
		if (joinRoleId === null || guild === undefined) {
			return
		}
		const member = await fetchMemberOrNull(guild, task.targetId)
		if (!member?.roles.cache.has(joinRoleId)) {
			return
		}
		try {
			await member.roles.remove(joinRoleId, "Fin de la période d'arrivée")
		} catch (error) {
			if (!isUnknownMemberError(error)) {
				throw error
			}
		}
	},
})
