import { AttachmentBuilder } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import type { Logger } from '../../core/logger/logger.ts'
import { planDeletedAttachments } from './plan_deleted_attachments.ts'
import type { DeletedAttachment } from './plan_deleted_attachments.ts'

const DOWNLOAD_TIMEOUT_MS = 15_000
/** Marge sur la taille annoncée par Discord (le proxy peut servir quelques octets de plus). */
const SIZE_MARGIN_BYTES = 64 * 1024

export type DeletedMessageFiles = {
	readonly files: readonly AttachmentBuilder[]
	/** Nom de l'image à afficher dans l'embed quand il n'y en a qu'une. */
	readonly embedImageName: string | null
	/** Fichiers non rejoints : non-images, trop lourds, au-delà de la limite ou indisponibles. */
	readonly listedNames: readonly string[]
}

async function download(
	attachment: Readonly<DeletedAttachment>,
	logger: Logger,
): Promise<Buffer | null> {
	try {
		return await downloadBuffer(attachment.proxyUrl, {
			maxBytes: attachment.size + SIZE_MARGIN_BYTES,
			timeoutMs: DOWNLOAD_TIMEOUT_MS,
		})
	} catch (error) {
		logger.warn(
			{ error, fileName: attachment.name, size: attachment.size },
			"Image d'un message supprimé non récupérée",
		)
		return null
	}
}

/**
 * Ré-télécharge les images d'un message supprimé depuis leur proxyURL (encore valide quelques
 * instants) pour les rejoindre au log. Les autres fichiers sont seulement listés.
 */
export async function collectDeletedMessageFiles(
	attachments: readonly DeletedAttachment[],
	logger: Logger,
): Promise<DeletedMessageFiles> {
	const plan = planDeletedAttachments(attachments)
	const downloads = await Promise.all(
		plan.toDownload.map(async (attachment) => ({
			name: attachment.name,
			buffer: await download(attachment, logger),
		})),
	)
	const files: AttachmentBuilder[] = []
	const listedNames = [...plan.listedNames]
	for (const { name, buffer } of downloads) {
		if (buffer === null) {
			listedNames.push(`${name} (indisponible)`)
		} else {
			files.push(new AttachmentBuilder(buffer, { name }))
		}
	}
	const onlyImage = files.length === 1 && attachments.length === 1
	return { files, embedImageName: onlyImage ? (files[0]?.name ?? null) : null, listedNames }
}
