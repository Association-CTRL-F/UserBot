import type sharpFactory from 'sharp'
import { SPAM_THRESHOLDS } from './spam_thresholds.ts'

type SharpFactory = typeof sharpFactory

async function loadSharp(): Promise<SharpFactory | null> {
	try {
		const module = await import('sharp')
		return module.default
	} catch {
		return null
	}
}

let sharpLoader: ReturnType<typeof loadSharp> | null = null

/**
 * Empreinte visuelle moyenne (16x16 en niveaux de gris, un bit par pixel). `null` si `sharp`
 * est indisponible ou si l'image est illisible. `sharp` n'est chargé qu'à la première utilisation.
 */
export async function computeImageVisualHash(buffer: Buffer): Promise<string | null> {
	sharpLoader ??= loadSharp()
	const sharp = await sharpLoader
	if (!sharp) {
		return null
	}

	const size = SPAM_THRESHOLDS.imageVisualHashSize
	let pixels: Buffer
	try {
		pixels = await sharp(buffer)
			.resize(size, size, { fit: 'fill' })
			.greyscale()
			.raw()
			.toBuffer()
	} catch {
		return null
	}

	if (pixels.length === 0) {
		return null
	}

	const average = [...pixels].reduce((sum, value) => sum + value, 0) / pixels.length

	return [...pixels].map((value) => (value >= average ? '1' : '0')).join('')
}
