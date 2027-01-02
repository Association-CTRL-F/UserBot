import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { describe, test } from 'node:test'
import sharp from 'sharp'
import { shrinkReportImage } from './shrink_report_image.ts'

function noiseImage(width: number, height: number): Promise<Buffer> {
	// Bruit aléatoire : incompressible comme une photo, contrairement à un motif régulier.
	const pixels = randomBytes(width * height * 3)
	return sharp(pixels, { raw: { width, height, channels: 3 } })
		.png()
		.toBuffer()
}

describe('shrinkReportImage', () => {
	test('réduit une grande image à 1600 px de côté, en WebP plus léger', async () => {
		const original = await noiseImage(3200, 2400)
		const shrunk = await shrinkReportImage(original)
		assert.ok(shrunk)
		const metadata = await sharp(shrunk).metadata()
		assert.equal(metadata.format, 'webp')
		assert.equal(metadata.width, 1600)
		assert.equal(metadata.height, 1200)
		assert.ok(shrunk.length < original.length)
	})

	test("n'agrandit pas une petite image", async () => {
		const shrunk = await shrinkReportImage(await noiseImage(300, 200))
		assert.ok(shrunk)
		const metadata = await sharp(shrunk).metadata()
		assert.equal(metadata.width, 300)
		assert.equal(metadata.height, 200)
	})

	test('conserve la transparence (un aplat noir rendrait le rapport illisible)', async () => {
		const original = await sharp({
			create: {
				width: 300,
				height: 200,
				channels: 4,
				background: { r: 255, g: 255, b: 255, alpha: 0 },
			},
		})
			.webp()
			.toBuffer()
		const shrunk = await shrinkReportImage(original)
		assert.ok(shrunk)
		const { data, info } = await sharp(shrunk).raw().toBuffer({ resolveWithObject: true })
		assert.equal(info.channels, 4)
		assert.equal(data[3], 0)
	})

	test('renvoie null pour un fichier illisible', async () => {
		assert.equal(await shrinkReportImage(Buffer.from('pas une image')), null)
	})

	test('deux copies identiques donnent le même résultat (dédoublonnage possible)', async () => {
		const original = await noiseImage(2000, 1000)
		const [first, second] = await Promise.all([
			shrinkReportImage(original),
			shrinkReportImage(original),
		])
		assert.ok(first && second)
		assert.ok(first.equals(second))
	})
})
