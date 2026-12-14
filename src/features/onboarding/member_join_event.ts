import { defineEvent } from '../../app/events/define_event.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { startJoinBanPrompt } from '../join_ban/start_join_ban_prompt.ts'
import { MuteRepository } from '../moderation/mutes/mute_repository.ts'
import { sanitizeMemberNickname } from '../usernames/sanitize_member_nickname.ts'
import { buildJoinLogEmbed } from './build_join_log_embed.ts'

/**
 * Arrivée d'un membre : pseudo corrigé, mute actif restauré, log d'arrivée puis proposition de
 * bannissement par réaction. Chaque étape est isolée : un échec n'empêche pas les suivantes.
 */
export const memberJoinEvent = defineEvent({
	event: 'guildMemberAdd',
	execute: async (context, member) => {
		const { guild } = member
		const config = context.config.current.guild
		if (member.user.bot || guild.id !== config.GUILD_ID) {
			return
		}

		await sanitizeMemberNickname(member, context)

		const mutedRoleId = config.roles.MUTED_ROLE_ID
		if (mutedRoleId !== null) {
			try {
				const mute = await new MuteRepository(context.db.userbot).findActive(
					guild.id,
					member.id,
				)
				if (
					mute !== null &&
					mute.endsAt > new Date() &&
					!member.roles.cache.has(mutedRoleId)
				) {
					await member.roles.add(mutedRoleId, 'Restauration automatique du mute actif')
				}
			} catch (error) {
				context.logger.error(
					{ error, userId: member.id },
					'Échec de la restauration du mute',
				)
			}
		}

		const channel = resolveSendableChannel(guild, config.channels.LEAVE_JOIN_CHANNEL_ID)
		if (channel === null) {
			return
		}
		const joinLogMessage = await channel.send({ embeds: [buildJoinLogEmbed(member)] })
		if (!joinLogMessage.inGuild()) {
			return
		}
		try {
			await startJoinBanPrompt(joinLogMessage, member, context)
		} catch (error) {
			context.logger.error(
				{ error, userId: member.id },
				"Échec de la proposition de bannissement à l'arrivée",
			)
		}
	},
})
