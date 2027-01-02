import type sharpFactory from 'sharp'

type SharpFactory = typeof sharpFactory

/** Plus grand côté des copies jointes au rapport : assez pour lire une capture d'écran. */
const MAX_SIDE_PX = 1600
const WEBP_QUALITY = 82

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
 * Réduit une image avant de la joindre au rapport : une photo d'appareil pèse plusieurs Mo et
 * ferait dépasser la limite d'envoi. Renvoie un WebP de 1600 px de côté au plus (orientation
 * EXIF appliquée), ou `null` si `sharp` est indisponible ou l'image illisible. Pas de JPEG : sans
 * transparence, une image transparente y devient noire.
 */
export async function shrinkReportImage(buffer: Buffer): Promise<Buffer | null> {
	sharpLoader ??= loadSharp()
	const sharp = await sharpLoader
	if (!sharp) {
		return null
	}
	try {
		return await sharp(buffer)
			.rotate()
			.resize({
				width: MAX_SIDE_PX,
				height: MAX_SIDE_PX,
				fit: 'inside',
				withoutEnlargement: true,
			})
			.webp({ quality: WEBP_QUALITY })
			.toBuffer()
	} catch {
		return null
	}
}
