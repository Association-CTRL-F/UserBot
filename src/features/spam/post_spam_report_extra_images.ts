import { ThreadAutoArchiveDuration } from 'discord.js'
import type { AttachmentBuilder, Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'

const THREAD_NAME_MAX_CHARS = 100

/**
 * Poste les images qui ne tiennent pas dans la galerie du rapport, dans un fil ouvert sur le
 * rapport (le salon reste lisible). Sans fil possible, elles partent en réponse au rapport.
 */
export async function postSpamReportExtraImages(
	reportMessage: Message,
	images: readonly AttachmentBuilder[],
	memberName: string,
	context: AppContext,
): Promise<void> {
	if (images.length === 0) {
		return
	}
	const payload = {
		content: `Images supplémentaires du spam de ${memberName}`,
		files: [...images],
		allowedMentions: { parse: [] },
	}
	try {
		const thread = await reportMessage.startThread({
			name: `Images du spam de ${memberName}`.slice(0, THREAD_NAME_MAX_CHARS),
			autoArchiveDuration: ThreadAutoArchiveDuration.OneWeek,
		})
		await thread.send(payload)
	} catch (error) {
		context.logger.warn(
			{ error, reportMessageId: reportMessage.id },
			'Fil des images du spam impossible : images envoyées en réponse au rapport',
		)
		await reportMessage.reply(payload).catch((replyError: unknown) => {
			context.logger.error(
				{ error: replyError, reportMessageId: reportMessage.id },
				'Envoi des images supplémentaires du spam impossible',
			)
		})
	}
}
