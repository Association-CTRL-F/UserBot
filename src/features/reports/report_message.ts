import type { Message, User } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import type { MessageReportSource } from '../../core/database/tables/message_report_reporters_table.ts'
import { deleteMessageAsBot } from '../../shared/delete_message_as_bot.ts'
import { KeyedSerializer } from '../../shared/keyed_serializer.ts'
import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { MessageReportRepository } from './message_report_repository.ts'
import type { MessageReport } from './message_report_repository.ts'
import type { MessageReportOutcome } from './message_report_outcome.ts'
import { REPORT_DELETION_THRESHOLD } from './report_deletion_threshold.ts'
import { refreshReportPost } from './refresh_report_post.ts'

/** Instance unique du bot : une chaîne de promesses par message suffit à éviter deux posts. */
const serializer = new KeyedSerializer()

export type ReportMessageInput = {
	readonly message: Message<true>
	readonly reporter: User
	readonly source: MessageReportSource
}

async function processReport(
	input: Readonly<ReportMessageInput>,
	context: AppContext,
): Promise<MessageReportOutcome> {
	const { message, reporter, source } = input
	const channel = resolveSendableChannel(
		message.guild,
		context.config.current.guild.channels.REPORT_CHANNEL_ID,
	)
	if (channel === null) {
		throw new MissingConfigurationError("Il n'y a pas de salon de signalement valide 😕")
	}
	const repository = new MessageReportRepository(context.db.userbot)

	let report: MessageReport | null = await repository.findByMessageId(message.id)
	if (report === null) {
		const reportId = await repository.create({
			guildId: message.guildId,
			messageId: message.id,
			channelId: message.channelId,
			authorUserId: message.author.id,
			reporterUserId: reporter.id,
			source,
		})
		if (reportId !== null) {
			try {
				await refreshReportPost(
					repository,
					channel,
					{ id: reportId, reportMessageId: null },
					message,
					[{ userId: reporter.id, reportedAt: new Date() }],
				)
			} catch (error) {
				// Sans post visible pour les modérateurs, le signalement ne doit pas bloquer les suivants.
				await repository.delete(reportId)
				throw error
			}
			return 'created'
		}
		report = await repository.findByMessageId(message.id)
		if (report === null) {
			throw new Error(`Signalement introuvable pour le message ${message.id}`)
		}
	}

	if (report.status !== 'open') {
		return 'closed'
	}
	if (!(await repository.addReporter(report.id, reporter.id, source))) {
		return 'duplicate'
	}
	const reporters = await repository.listReporters(report.id)
	await refreshReportPost(repository, channel, report, message, reporters)
	if (reporters.length >= REPORT_DELETION_THRESHOLD) {
		await deleteMessageAsBot(message, context.caches)
		await repository.setStatus(report.id, 'deleted')
		return 'deleted'
	}
	return 'added'
}

/** Signale un message (menu contextuel ou réaction 🚨) : un seul post par message signalé. */
export function reportMessage(
	input: Readonly<ReportMessageInput>,
	context: AppContext,
): Promise<MessageReportOutcome> {
	return serializer.run(input.message.id, () => processReport(input, context))
}
