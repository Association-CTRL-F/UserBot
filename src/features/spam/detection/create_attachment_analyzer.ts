import { createHash } from 'node:crypto'
import { TtlMap } from '../../../core/cache/ttl_map.ts'
import { downloadBuffer } from '../../../core/download/download_buffer.ts'
import type { AttachmentAnalysis } from './attachment_analysis.ts'
import { computeImageVisualHash } from './compute_image_visual_hash.ts'
import { isImageFileName } from './is_image_file_name.ts'
import type { SpamAttachmentInput } from './spam_attachment_input.ts'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'

export type AttachmentAnalyzer = {
	readonly analyze: (attachment: Readonly<SpamAttachmentInput>) => Promise<AttachmentAnalysis>
	/** Arrête le nettoyage périodique du cache. */
	readonly stop: () => void
}

type AttachmentAnalyzerOptions = {
	/** Téléchargement des octets d'une pièce jointe ; remplaçable dans les tests. */
	readonly download?: (url: string) => Promise<Buffer>
}

function downloadForAnalysis(url: string): Promise<Buffer> {
	return downloadBuffer(url, {
		maxBytes: SPAM_THRESHOLDS.attachmentHashMaxBytes,
		timeoutMs: 10_000,
	})
}

/**
 * Crée un analyseur de pièces jointes (hash SHA-256 + empreinte visuelle des images) avec son
 * propre cache : 500 résultats pendant 30 minutes. Sans téléchargement possible, il se rabat
 * sur une empreinte de métadonnées (taille, type, dimensions).
 */
export function createAttachmentAnalyzer(
	options: Readonly<AttachmentAnalyzerOptions> = {},
): AttachmentAnalyzer {
	const download = options.download ?? downloadForAnalysis
	const cache = new TtlMap<string, AttachmentAnalysis>({
		cleanupIntervalMs: 300_000,
		maxSize: SPAM_THRESHOLDS.analysisCacheMaxSize,
	})

	async function analyze(attachment: Readonly<SpamAttachmentInput>): Promise<AttachmentAnalysis> {
		const size = attachment.size
		const contentType = (attachment.contentType ?? 'unknown').toLowerCase()
		const image = contentType.startsWith('image/') || isImageFileName(attachment.name ?? '')
		const kind = image ? 'image' : 'file'
		const url = attachment.proxyURL ?? attachment.url
		const cacheKey = url ? `${url}:${size}:${contentType}` : null

		const cached = cacheKey === null ? undefined : cache.get(cacheKey)
		if (cached) {
			return cached
		}

		const metaFingerprint = `${kind}-meta:${size}:${contentType}:${attachment.width ?? 0}:${attachment.height ?? 0}`
		const buffer =
			url && size <= SPAM_THRESHOLDS.attachmentHashMaxBytes
				? await download(url).catch(() => null)
				: null

		let result: AttachmentAnalysis
		if (buffer) {
			const exactHash = createHash('sha256').update(buffer).digest('hex')
			result = {
				fingerprint: `${kind}-hash:${exactHash}`,
				exactHash,
				metaFingerprint,
				visualHash: image ? await computeImageVisualHash(buffer) : null,
				isImage: image,
				strength: 'hash',
			}
		} else {
			result = {
				fingerprint: metaFingerprint,
				exactHash: null,
				metaFingerprint,
				visualHash: null,
				isImage: image,
				strength: 'meta',
			}
		}

		if (cacheKey !== null) {
			cache.set(cacheKey, result, SPAM_THRESHOLDS.analysisCacheTtlMs)
		}
		return result
	}

	return {
		analyze,
		stop: () => {
			cache.stop()
		},
	}
}
