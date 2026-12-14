import { defineEvent } from '../../app/events/define_event.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { AlertRepository } from '../alerts/alert_repository.ts'
import { alertsCache } from '../alerts/alerts_cache.ts'
import { buildLeaveLogEmbed } from './build_leave_log_embed.ts'

/** Départ d'un membre : ses alertes sont supprimées et le départ est consigné. */
export const memberLeaveEvent = defineEvent({
	event: 'guildMemberRemove',
	execute: async (context, member) => {
		const { guild } = member
		const config = context.config.current.guild
		if (member.user.bot || guild.id !== config.GUILD_ID) {
			return
		}

		try {
			await new AlertRepository(context.db.userbot).deleteAllByUser(guild.id, member.id)
			alertsCache.delete(guild.id)
		} catch (error) {
			context.logger.error(
				{ error, userId: member.id },
				'Échec de la suppression des alertes',
			)
		}

		const channel = resolveSendableChannel(guild, config.channels.LEAVE_JOIN_CHANNEL_ID)
		if (channel !== null) {
			await channel.send({ embeds: [buildLeaveLogEmbed(member)] })
		}
	},
})
