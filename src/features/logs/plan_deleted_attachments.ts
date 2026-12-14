import { isImageFileName } from '../spam/detection/is_image_file_name.ts'

export type DeletedAttachment = {
	readonly name: string
	readonly proxyUrl: string
}

export type DeletedAttachmentsPlan = {
	/** Images à retélécharger puis rejoindre au log. */
	readonly toDownload: readonly DeletedAttachment[]
	/** Noms des fichiers seulement listés (non-images ou au-delà de la limite). */
	readonly listedNames: readonly string[]
}

export const MAX_REATTACHED_FILES = 10

/** Sépare les images à rejoindre (au plus `maxFiles`) des fichiers simplement listés. */
export function planDeletedAttachments(
	attachments: readonly DeletedAttachment[],
	maxFiles: number = MAX_REATTACHED_FILES,
): DeletedAttachmentsPlan {
	const toDownload: DeletedAttachment[] = []
	const listedNames: string[] = []
	for (const attachment of attachments) {
		if (isImageFileName(attachment.name) && toDownload.length < maxFiles) {
			toDownload.push(attachment)
		} else {
			listedNames.push(attachment.name)
		}
	}
	return { toDownload, listedNames }
}
