import { AuditLogEvent } from 'discord.js'
import { defineEvent } from '../../app/events/define_event.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { buildBanEventEmbed } from './build_ban_event_embed.ts'
import { findBanAuditEntry } from './find_ban_audit_entry.ts'
import { resolveAuditExecutor } from './resolve_audit_executor.ts'

/** Journalise les bannissements faits hors du bot ; ceux du bot se journalisent eux-mêmes. */
export const guildBanAddEvent = defineEvent({
	event: 'guildBanAdd',
	execute: async (context, partialBan) => {
		const guild = partialBan.guild
		if (guild.id !== context.config.current.guild.GUILD_ID || partialBan.user.bot) {
			return
		}
		const channel = resolveSendableChannel(
			guild,
			context.config.current.guild.channels.LOGS_BANS_CHANNEL_ID,
		)
		if (channel === null) {
			return
		}
		const ban = partialBan.partial
			? await partialBan.fetch().catch(() => partialBan)
			: partialBan
		const entry = await findBanAuditEntry(guild, AuditLogEvent.MemberBanAdd, ban.user.id)
		if (entry !== null && entry.executorId === context.client.user?.id) {
			return
		}
		await channel.send({
			embeds: [
				buildBanEventEmbed({
					kind: 'ban',
					user: ban.user,
					executor: await resolveAuditExecutor(context.client, entry?.executorId),
					reason: ban.reason ?? entry?.reason ?? null,
				}),
			],
		})
	},
})
