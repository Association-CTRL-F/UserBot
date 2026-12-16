import { defineEvent } from '../../app/events/define_event.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { buildDeletedMessageEmbed } from './build_deleted_message_embed.ts'
import { closeMessageThread } from './close_message_thread.ts'
import { collectDeletedMessageFiles } from './collect_deleted_message_files.ts'
import { findMessageDeleteExecutor } from './find_message_delete_executor.ts'

/** Journalise les messages supprimés (hors bots, hors suppressions du bot, hors salons exclus). */
export const messageDeleteEvent = defineEvent({
	event: 'messageDelete',
	execute: async (context, message) => {
		if (
			message.partial ||
			message.author.bot ||
			!message.inGuild() ||
			message.guildId !== context.config.current.guild.GUILD_ID ||
			context.caches.botDeletedMessageIds.has(message.id)
		) {
			return
		}
		const { channels, managers } = context.config.current.guild
		const logsChannel = resolveSendableChannel(message.guild, channels.LOGS_MESSAGES_CHANNEL_ID)
		if (
			logsChannel === null ||
			managers.NOLOGS_MANAGER_CHANNELS_IDS.includes(message.channelId)
		) {
			return
		}

		const executor = await findMessageDeleteExecutor(message)
		await closeMessageThread(message)

		const attachments = [...message.attachments.values()].map((attachment) => ({
			name: attachment.name,
			proxyUrl: attachment.proxyURL,
			size: attachment.size,
		}))
		const { files, embedImageName, listedNames } = await collectDeletedMessageFiles(
			attachments,
			context.logger,
		)
		await logsChannel.send({
			embeds: [
				buildDeletedMessageEmbed({
					message,
					executor,
					embedImageName,
					listedFileNames: listedNames,
				}),
			],
			files: [...files],
		})
	},
})
