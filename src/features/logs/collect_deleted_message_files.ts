import { AttachmentBuilder } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import { planDeletedAttachments } from './plan_deleted_attachments.ts'
import type { DeletedAttachment } from './plan_deleted_attachments.ts'

const MAX_FILE_BYTES = 8 * 1024 * 1024
const DOWNLOAD_TIMEOUT_MS = 10_000
/** Budget total d'un envoi : en dessous de la limite d'upload d'un serveur sans boost. */
const MAX_TOTAL_BYTES = 9 * 1024 * 1024

export type DeletedMessageFiles = {
	readonly files: readonly AttachmentBuilder[]
	/** Nom de l'image à afficher dans l'embed quand il n'y en a qu'une. */
	readonly embedImageName: string | null
	/** Fichiers non rejoints : non-images, trop nombreux, trop lourds ou indisponibles. */
	readonly listedNames: readonly string[]
}

/**
 * Ré-télécharge les images d'un message supprimé depuis leur proxyURL (parfois encore valide
 * quelques instants) pour les rejoindre au log. Les autres fichiers sont seulement listés.
 */
export async function collectDeletedMessageFiles(
	attachments: readonly DeletedAttachment[],
): Promise<DeletedMessageFiles> {
	const plan = planDeletedAttachments(attachments)
	const downloads = await Promise.all(
		plan.toDownload.map(async (attachment) => ({
			name: attachment.name,
			buffer: await downloadBuffer(attachment.proxyUrl, {
				maxBytes: MAX_FILE_BYTES,
				timeoutMs: DOWNLOAD_TIMEOUT_MS,
			}).catch(() => null),
		})),
	)
	const files: AttachmentBuilder[] = []
	const listedNames = [...plan.listedNames]
	let totalBytes = 0
	for (const download of downloads) {
		if (download.buffer === null || totalBytes + download.buffer.length > MAX_TOTAL_BYTES) {
			listedNames.push(download.name)
			continue
		}
		totalBytes += download.buffer.length
		files.push(new AttachmentBuilder(download.buffer, { name: download.name }))
	}
	const onlyImage = files.length === 1 && attachments.length === 1
	return { files, embedImageName: onlyImage ? (files[0]?.name ?? null) : null, listedNames }
}
