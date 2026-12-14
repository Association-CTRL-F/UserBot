import type { AttachmentAnalysis } from './attachment_analysis.ts'
import { normalizeSpamText } from './normalize_spam_text.ts'
import type { SpamPayload } from './spam_payload.ts'

function sortedNonEmpty(values: readonly (string | null)[]): string[] {
	return values.filter((value): value is string => Boolean(value)).sort()
}

/** Construit l'empreinte d'un message à partir de son texte brut et de l'analyse de ses pièces jointes. */
export function buildSpamPayload(
	content: string,
	analyses: readonly AttachmentAnalysis[],
): SpamPayload {
	const fingerprints = sortedNonEmpty(analyses.map((analysis) => analysis.fingerprint))
	const metaFingerprints = sortedNonEmpty(analyses.map((analysis) => analysis.metaFingerprint))
	const imageAnalyses = analyses.filter((analysis) => analysis.isImage)

	return {
		text: normalizeSpamText(content),
		attachmentFingerprints: fingerprints,
		attachmentExactHashes: sortedNonEmpty(analyses.map((analysis) => analysis.exactHash)),
		attachmentMetaFingerprints: metaFingerprints,
		attachmentSignature: fingerprints.join('|'),
		attachmentMetaSignature: metaFingerprints.join('|'),
		imageVisualHashes: imageAnalyses.flatMap((analysis) =>
			analysis.visualHash ? [analysis.visualHash] : [],
		),
		attachmentCount: analyses.length,
		imageAttachmentCount: imageAnalyses.length,
		nonImageAttachmentCount: analyses.length - imageAnalyses.length,
		hasAttachments: analyses.length > 0,
		hasImageAttachments: imageAnalyses.length > 0,
	}
}
