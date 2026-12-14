import { AttachmentBuilder } from 'discord.js'
import type { Message } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import { isImageFileName } from './detection/is_image_file_name.ts'
import { SPAM_THRESHOLDS } from './detection/spam_thresholds.ts'

export type SpamReportAssets = {
	/** Première image retéléchargée, à joindre au rapport car les originaux vont être supprimés. */
	readonly embedImage: AttachmentBuilder | null
	readonly attachmentLabels: readonly string[]
}

/** Prépare les pièces jointes du rapport : liste lisible et copie de la première image. */
export async function buildSpamReportAssets(
	messages: readonly Message<true>[],
): Promise<SpamReportAssets> {
	let embedImage: AttachmentBuilder | null = null
	const attachmentLabels: string[] = []
	let attachmentIndex = 0

	for (const message of messages) {
		for (const attachment of message.attachments.values()) {
			attachmentIndex += 1

			const originalName = attachment.name || `fichier-${attachmentIndex}`
			attachmentLabels.push(`• ${originalName} — <#${message.channelId}>`)

			if (embedImage || !isImageFileName(originalName)) {
				continue
			}

			const buffer = await downloadBuffer(attachment.proxyURL || attachment.url, {
				maxBytes: SPAM_THRESHOLDS.attachmentHashMaxBytes,
				timeoutMs: 10_000,
			}).catch(() => null)

			if (buffer) {
				embedImage = new AttachmentBuilder(buffer, {
					name: `${message.id}-${attachmentIndex}-${originalName}`,
				})
			}
		}
	}

	return { embedImage, attachmentLabels }
}
