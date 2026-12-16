import { isImageFileName } from '../spam/detection/is_image_file_name.ts'
import { formatFileSize } from './format_file_size.ts'

export type DeletedAttachment = {
	readonly name: string
	readonly proxyUrl: string
	/** Taille annoncée par Discord, en octets. */
	readonly size: number
}

export type DeletedAttachmentsLimits = {
	readonly maxFiles: number
	/** Limite d'envoi de Discord par fichier. */
	readonly maxFileBytes: number
	/** Budget d'un message de log : borne aussi la mémoire utilisée par les téléchargements. */
	readonly maxTotalBytes: number
}

export type DeletedAttachmentsPlan = {
	/** Images à retélécharger puis rejoindre au log. */
	readonly toDownload: readonly DeletedAttachment[]
	/** Fichiers seulement listés, avec la raison quand ce sont des images écartées. */
	readonly listedNames: readonly string[]
}

const MIB = 1024 * 1024

/** Discord accepte 20 Mio par fichier depuis le 3 septembre 2026, bots compris. */
const DELETED_ATTACHMENTS_LIMITS: DeletedAttachmentsLimits = {
	maxFiles: 10,
	maxFileBytes: 20 * MIB,
	maxTotalBytes: 20 * MIB,
}

/**
 * Choisit, d'après leur taille annoncée, les images à rejoindre au log ; les autres fichiers
 * sont listés, et une image écartée l'est avec sa raison.
 */
export function planDeletedAttachments(
	attachments: readonly DeletedAttachment[],
	limits: Readonly<DeletedAttachmentsLimits> = DELETED_ATTACHMENTS_LIMITS,
): DeletedAttachmentsPlan {
	const toDownload: DeletedAttachment[] = []
	const listedNames: string[] = []
	let totalBytes = 0
	for (const attachment of attachments) {
		if (!isImageFileName(attachment.name)) {
			listedNames.push(attachment.name)
		} else if (attachment.size > limits.maxFileBytes) {
			listedNames.push(`${attachment.name} (${formatFileSize(attachment.size)}, trop lourde)`)
		} else if (
			toDownload.length >= limits.maxFiles ||
			totalBytes + attachment.size > limits.maxTotalBytes
		) {
			listedNames.push(`${attachment.name} (limite d'envoi atteinte)`)
		} else {
			toDownload.push(attachment)
			totalBytes += attachment.size
		}
	}
	return { toDownload, listedNames }
}
