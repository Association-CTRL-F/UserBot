import { AuditLogEvent } from 'discord.js'
import { defineEvent } from '../../app/events/define_event.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { buildBanEventEmbed } from './build_ban_event_embed.ts'
import { findBanAuditEntry } from './find_ban_audit_entry.ts'
import { resolveAuditExecutor } from './resolve_audit_executor.ts'

/** Journalise les débannissements faits hors du bot ; ceux de `/unban` se journalisent eux-mêmes. */
export const guildBanRemoveEvent = defineEvent({
	event: 'guildBanRemove',
	execute: async (context, ban) => {
		const guild = ban.guild
		if (guild.id !== context.config.current.guild.GUILD_ID || ban.user.bot) {
			return
		}
		const channel = resolveSendableChannel(
			guild,
			context.config.current.guild.channels.LOGS_BANS_CHANNEL_ID,
		)
		if (channel === null) {
			return
		}
		const entry = await findBanAuditEntry(guild, AuditLogEvent.MemberBanRemove, ban.user.id)
		if (entry !== null && entry.executorId === context.client.user?.id) {
			return
		}
		await channel.send({
			embeds: [
				buildBanEventEmbed({
					kind: 'unban',
					user: ban.user,
					executor: await resolveAuditExecutor(context.client, entry?.executorId),
					reason: null,
				}),
			],
		})
	},
})
