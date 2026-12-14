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
	test('réduit une grande image à 1600 px de côté, en JPEG plus léger', async () => {
		const original = await noiseImage(3200, 2400)
		const shrunk = await shrinkReportImage(original)
		assert.ok(shrunk)
		const metadata = await sharp(shrunk).metadata()
		assert.equal(metadata.format, 'jpeg')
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
