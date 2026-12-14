import { defineEvent } from '../../app/events/define_event.ts'
import { sanitizeMemberNickname } from '../usernames/sanitize_member_nickname.ts'
import { detectMembershipScreeningPass } from './detect_membership_screening_pass.ts'
import { isUnknownMemberError } from './is_unknown_member_error.ts'
import { scheduleJoinRoleRemoval } from './schedule_join_role_removal.ts'

/**
 * Mise à jour d'un membre : à la fin du filtre d'adhésion, rôles membre et arrivée sont donnés et
 * le retrait du rôle d'arrivée est planifié (tâche durable) ; le pseudo est ensuite vérifié.
 */
export const memberUpdateEvent = defineEvent({
	event: 'guildMemberUpdate',
	execute: async (context, oldMember, newMember) => {
		const config = context.config.current.guild
		if (newMember.user.bot || newMember.guild.id !== config.GUILD_ID) {
			return
		}
		const { MEMBER_ROLE_ID, JOIN_ROLE_ID } = config.roles
		const now = new Date()

		if (
			MEMBER_ROLE_ID !== null &&
			JOIN_ROLE_ID !== null &&
			detectMembershipScreeningPass({
				oldMemberPartial: oldMember.partial,
				oldPending: oldMember.pending,
				newPending: newMember.pending,
				newHasMemberRole: newMember.roles.cache.has(MEMBER_ROLE_ID),
				joinedAt: newMember.joinedAt,
				now,
			})
		) {
			try {
				await Promise.all([
					newMember.roles.add(MEMBER_ROLE_ID),
					newMember.roles.add(JOIN_ROLE_ID),
				])
				await scheduleJoinRoleRemoval(context, newMember.id, now)
			} catch (error) {
				if (!isUnknownMemberError(error)) {
					throw error
				}
				return
			}
		}

		await sanitizeMemberNickname(newMember, context)
	},
})
