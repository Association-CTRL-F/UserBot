import { defineEvent } from '../../app/events/define_event.ts'
import { scheduleJoinRoleRemoval } from './schedule_join_role_removal.ts'

/**
 * Au démarrage, charge tous les membres puis planifie le retrait du rôle d'arrivée de ceux qui le
 * portent encore (à `arrivée + TIMEOUT_JOIN`, ou tout de suite si c'est dépassé). Reprend aussi
 * les membres qui l'avaient reçu sous l'ancien bot ; relancer est sans effet de bord.
 */
export const joinRoleStartupEvent = defineEvent({
	event: 'clientReady',
	once: true,
	execute: async (context, client) => {
		const config = context.config.current.guild
		const joinRoleId = config.roles.JOIN_ROLE_ID
		const guild = client.guilds.cache.get(config.GUILD_ID)
		if (joinRoleId === null || guild === undefined) {
			return
		}
		const members = await guild.members.fetch()
		const now = new Date()
		let scheduled = 0
		for (const member of members.values()) {
			if (member.user.bot || !member.roles.cache.has(joinRoleId)) {
				continue
			}
			await scheduleJoinRoleRemoval(
				context,
				member.id,
				member.joinedAt ?? now,
				'keep-existing',
			)
			scheduled++
		}
		context.logger.info({ scheduled }, "Retraits du rôle d'arrivée planifiés au démarrage")
	},
})
