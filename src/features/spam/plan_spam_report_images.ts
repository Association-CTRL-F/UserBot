import { createHash } from 'node:crypto'
import { extname } from 'node:path'

export type DownloadedImage = {
	readonly name: string
	/** `null` : téléchargement impossible. */
	readonly buffer: Buffer | null
}

export type SpamReportImage = {
	/** Nom sûr pour `attachment://` (Discord réécrit les noms à espaces ou accents). */
	readonly fileName: string
	readonly buffer: Buffer
}

export type SpamReportImagesOptions = {
	readonly maxFiles: number
	/**
	 * Budget total du rapport et de son fil : il borne la mémoire, et une image non réduite
	 * (original gardé) ne dépasse ainsi jamais la limite d'envoi de Discord par fichier.
	 */
	readonly maxTotalBytes: number
}

/** Discord accepte 20 Mio par fichier depuis le 3 septembre 2026, bots compris. */
const DEFAULT_OPTIONS: SpamReportImagesOptions = {
	maxFiles: 10,
	maxTotalBytes: 20 * 1024 * 1024,
}

function safeExtension(name: string): string {
	const extension = extname(name).toLowerCase()
	return /^\.[a-z0-9]{1,5}$/.test(extension) ? extension : '.png'
}

export type SpamReportImagesPlan = {
	readonly images: readonly SpamReportImage[]
	/** Images différentes écartées faute de place (nombre de fichiers ou poids total). */
	readonly droppedCount: number
}

/**
 * Choisit les images à joindre au rapport, dans l'ordre des messages : chaque image différente
 * une seule fois (un spam reposte souvent la même dans chaque salon), dans la limite du nombre
 * de fichiers et du poids total. Les images indisponibles sont ignorées, celles hors limites
 * comptées dans `droppedCount`.
 */
export function planSpamReportImages(
	downloads: readonly DownloadedImage[],
	options: Readonly<SpamReportImagesOptions> = DEFAULT_OPTIONS,
): SpamReportImagesPlan {
	const seen = new Set<string>()
	const images: SpamReportImage[] = []
	let droppedCount = 0
	let totalBytes = 0
	for (const download of downloads) {
		if (download.buffer === null) {
			continue
		}
		const hash = createHash('sha256').update(download.buffer).digest('hex')
		if (seen.has(hash)) {
			continue
		}
		seen.add(hash)
		if (
			images.length >= options.maxFiles ||
			totalBytes + download.buffer.length > options.maxTotalBytes
		) {
			droppedCount += 1
			continue
		}
		totalBytes += download.buffer.length
		images.push({
			fileName: `spam-${images.length + 1}${safeExtension(download.name)}`,
			buffer: download.buffer,
		})
	}
	return { images, droppedCount }
}
