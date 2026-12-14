import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { Message, SendableChannels } from 'discord.js'
import { buildReportEmbed } from './build_report_embed.ts'
import type {
	MessageReport,
	MessageReportRepository,
	ReportReporter,
} from './message_report_repository.ts'

/**
 * Publie ou met à jour l'embed du signalement dans le salon de signalements. Si le post a été
 * supprimé entre-temps, il est republié. Renvoie l'identifiant du post.
 */
export async function refreshReportPost(
	repository: MessageReportRepository,
	channel: SendableChannels,
	report: Pick<MessageReport, 'id' | 'reportMessageId'>,
	message: Message,
	reporters: readonly ReportReporter[],
): Promise<string> {
	const payload = { embeds: [buildReportEmbed(message, reporters)] }
	let postId: string | null = null
	if (report.reportMessageId !== null) {
		try {
			const post = await channel.messages.edit(report.reportMessageId, payload)
			postId = post.id
		} catch (error) {
			if (
				!(error instanceof DiscordAPIError) ||
				error.code !== RESTJSONErrorCodes.UnknownMessage
			) {
				throw error
			}
		}
	}
	postId ??= (await channel.send(payload)).id
	if (postId !== report.reportMessageId) {
		await repository.setReportMessageId(report.id, postId)
	}
	return postId
}
