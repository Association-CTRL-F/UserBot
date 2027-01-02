import { AttachmentBuilder } from 'discord.js'
import type { Message } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import { isImageFileName } from './detection/is_image_file_name.ts'
import { planSpamReportImages } from './plan_spam_report_images.ts'
import type { DownloadedImage } from './plan_spam_report_images.ts'
import { shrinkReportImage } from './shrink_report_image.ts'
import { summarizeSpamAttachments } from './summarize_spam_attachments.ts'
import type { SpamAttachmentRef } from './summarize_spam_attachments.ts'

/** Au-delà, les images ne sont plus téléchargées (elles restent listées). */
const MAX_IMAGE_DOWNLOADS = 20
/** Taille d'une image d'origine (photo d'appareil, serveur boosté) avant réduction. */
const MAX_ORIGINAL_BYTES = 25 * 1024 * 1024
/** Discord regroupe en galerie jusqu'à 4 images d'embeds qui partagent la même URL. */
const GALLERY_MAX_IMAGES = 4

export type SpamReportAssets = {
	/**
	 * Images différentes retéléchargées puis réduites (les originaux vont être supprimés) : les
	 * premières en galerie dans le rapport, les autres dans un fil ouvert sur le rapport.
	 */
	readonly galleryImages: readonly AttachmentBuilder[]
	readonly extraImages: readonly AttachmentBuilder[]
	/** Images différentes qui n'ont pas pu être jointes (limites de taille ou de nombre). */
	readonly droppedImageCount: number
	/** Une ligne par salon : nombre et noms des fichiers. */
	readonly attachmentLabels: readonly string[]
}

/** Télécharge une image puis la réduit ; sans réduction possible, l'original est gardé. */
async function downloadReportImage(name: string, url: string): Promise<DownloadedImage> {
	const original = await downloadBuffer(url, {
		maxBytes: MAX_ORIGINAL_BYTES,
		timeoutMs: 15_000,
	}).catch(() => null)
	if (original === null) {
		return { name, buffer: null }
	}
	const shrunk = await shrinkReportImage(original)
	return shrunk === null ? { name, buffer: original } : { name: 'image.webp', buffer: shrunk }
}

/** Prépare les pièces jointes du rapport : liste lisible et copie des images. */
export async function buildSpamReportAssets(
	messages: readonly Message<true>[],
): Promise<SpamReportAssets> {
	const attachments: SpamAttachmentRef[] = []
	const toDownload: { readonly name: string; readonly url: string }[] = []
	let attachmentIndex = 0

	for (const message of messages) {
		for (const attachment of message.attachments.values()) {
			attachmentIndex += 1
			const name = attachment.name || `fichier-${attachmentIndex}`
			attachments.push({ name, channelId: message.channelId })
			if (isImageFileName(name) && toDownload.length < MAX_IMAGE_DOWNLOADS) {
				toDownload.push({ name, url: attachment.proxyURL || attachment.url })
			}
		}
	}

	const downloads = await Promise.all(
		toDownload.map(({ name, url }) => downloadReportImage(name, url)),
	)
	const plan = planSpamReportImages(downloads)
	const images = plan.images.map(
		(image) => new AttachmentBuilder(image.buffer, { name: image.fileName }),
	)
	return {
		galleryImages: images.slice(0, GALLERY_MAX_IMAGES),
		extraImages: images.slice(GALLERY_MAX_IMAGES),
		droppedImageCount: plan.droppedCount,
		attachmentLabels: summarizeSpamAttachments(attachments),
	}
}
