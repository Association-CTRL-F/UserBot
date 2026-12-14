import type { AttachmentAnalysis } from './attachment_analysis.ts'
import { buildSpamPayload } from './build_spam_payload.ts'
import type { SpamPayload } from './spam_payload.ts'

/** Pièce jointe fictive : `hash` null = analyse de secours (métadonnées seules). */
export type AttachmentSpec = {
	readonly kind: 'image' | 'file'
	readonly hash: string | null
	/** Graine de l'empreinte visuelle (images uniquement). */
	readonly visual: string | null
	/** Nombre de bits inversés dans l'empreinte visuelle (distance de Hamming voulue). */
	readonly flips: number
	/** Empreinte de métadonnées explicite ; unique par défaut. */
	readonly meta: string | null
}

export type PayloadSpec = {
	readonly text: string
	readonly attachments?: readonly AttachmentSpec[]
}

let uniqueMetaCounter = 0

function seededRandom(seed: string): () => number {
	let state = Array.from(seed).reduce(
		(sum, char) => (Math.imul(sum, 31) + char.charCodeAt(0)) >>> 0,
		7,
	)
	return () => {
		state = (state + 0x6d2b79f5) >>> 0
		let value = state
		value = Math.imul(value ^ (value >>> 15), value | 1)
		value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
		return ((value ^ (value >>> 14)) >>> 0) / 4294967296
	}
}

/** Empreinte visuelle de 256 bits dérivée d'une graine, avec `flips` bits inversés. */
function visualBits(seed: string, flips: number): string {
	const random = seededRandom(seed)
	const bits = Array.from({ length: 256 }, () => (random() < 0.5 ? '0' : '1'))
	for (let index = 0; index < flips; index += 1) {
		const position = (index * 7) % 256
		bits[position] = bits[position] === '0' ? '1' : '0'
	}
	return bits.join('')
}

function toAnalysis(spec: Readonly<AttachmentSpec>): AttachmentAnalysis {
	uniqueMetaCounter += 1
	const metaFingerprint = spec.meta ?? `${spec.kind}-meta:u${uniqueMetaCounter}`
	return {
		fingerprint: spec.hash ? `${spec.kind}-hash:${spec.hash}` : metaFingerprint,
		exactHash: spec.hash,
		metaFingerprint,
		visualHash: spec.visual ? visualBits(spec.visual, spec.flips) : null,
		isImage: spec.kind === 'image',
		strength: spec.hash ? 'hash' : 'meta',
	}
}

/** Fabrique de test : construit une charge utile à partir d'une description compacte. */
export function createSpamPayload(spec: Readonly<PayloadSpec>): SpamPayload {
	return buildSpamPayload(spec.text, (spec.attachments ?? []).map(toAnalysis))
}
