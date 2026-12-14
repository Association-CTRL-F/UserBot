import type { Attachment } from 'discord.js'
import { downloadBuffer } from '../../core/download/download_buffer.ts'
import type { Logger } from '../../core/logger/logger.ts'
import { buildProofFileName } from './build_proof_file_name.ts'

export type ProofFile = {
	readonly name: string
	readonly data: Buffer
	readonly isImage: boolean
}

/**
 * Télécharge une preuve pour la ré-envoyer en fichier (le lien CDN Discord expire).
 * Renvoie `null` si le téléchargement échoue : la sanction ne doit pas en dépendre.
 */
export async function downloadProof(
	attachment: Attachment | null,
	logger: Logger,
): Promise<ProofFile | null> {
	if (attachment === null) {
		return null
	}
	try {
		return {
			name: buildProofFileName(attachment.name),
			data: await downloadBuffer(attachment.url),
			isImage: attachment.contentType?.startsWith('image/') ?? false,
		}
	} catch (error) {
		logger.warn(
			{ error, attachmentId: attachment.id },
			'Téléchargement de la preuve impossible',
		)
		return null
	}
}
