import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { describe, test } from 'node:test'
import sharp from 'sharp'
import { createAttachmentAnalyzer } from './create_attachment_analyzer.ts'
import type { SpamAttachmentInput } from './spam_attachment_input.ts'

function buildAttachment(overrides: Partial<SpamAttachmentInput> = {}): SpamAttachmentInput {
	return {
		name: 'photo.png',
		contentType: 'image/png',
		size: 1000,
		width: 16,
		height: 16,
		url: 'https://cdn.example/photo.png',
		proxyURL: 'https://proxy.example/photo.png',
		...overrides,
	}
}

async function buildGradientPng(): Promise<Buffer> {
	const pixels = Buffer.alloc(16 * 16 * 3)
	for (let index = 0; index < pixels.length; index += 1) {
		pixels[index] = (index % 48) * 5
	}
	return sharp(pixels, { raw: { width: 16, height: 16, channels: 3 } })
		.png()
		.toBuffer()
}

describe('createAttachmentAnalyzer', () => {
	test('calcule le hash exact et l’empreinte visuelle d’une image', async () => {
		const png = await buildGradientPng()
		const analyzer = createAttachmentAnalyzer({ download: () => Promise.resolve(png) })
		const result = await analyzer.analyze(buildAttachment())
		const expectedHash = createHash('sha256').update(png).digest('hex')
		assert.equal(result.strength, 'hash')
		assert.equal(result.exactHash, expectedHash)
		assert.equal(result.fingerprint, `image-hash:${expectedHash}`)
		assert.equal(result.isImage, true)
		assert.match(result.visualHash ?? '', /^[01]{256}$/)
		analyzer.stop()
	})

	test('un fichier non image n’a pas d’empreinte visuelle', async () => {
		const analyzer = createAttachmentAnalyzer({
			download: () => Promise.resolve(Buffer.from('abc')),
		})
		const result = await analyzer.analyze(
			buildAttachment({ name: 'doc.pdf', contentType: 'application/pdf' }),
		)
		assert.equal(result.isImage, false)
		assert.equal(result.visualHash, null)
		assert.match(result.fingerprint, /^file-hash:/)
		analyzer.stop()
	})

	test('se rabat sur les métadonnées si le téléchargement échoue', async () => {
		const analyzer = createAttachmentAnalyzer({
			download: () => Promise.reject(new Error('réseau')),
		})
		const result = await analyzer.analyze(buildAttachment())
		assert.equal(result.strength, 'meta')
		assert.equal(result.exactHash, null)
		assert.equal(result.fingerprint, 'image-meta:1000:image/png:16:16')
		analyzer.stop()
	})

	test('ne télécharge pas un fichier de plus de 8 Mo', async () => {
		let downloads = 0
		const analyzer = createAttachmentAnalyzer({
			download: () => {
				downloads += 1
				return Promise.resolve(Buffer.from('x'))
			},
		})
		const result = await analyzer.analyze(buildAttachment({ size: 8 * 1024 * 1024 + 1 }))
		assert.equal(downloads, 0)
		assert.equal(result.strength, 'meta')
		analyzer.stop()
	})

	test('met le résultat en cache', async () => {
		let downloads = 0
		const analyzer = createAttachmentAnalyzer({
			download: () => {
				downloads += 1
				return Promise.resolve(Buffer.from('abc'))
			},
		})
		const first = await analyzer.analyze(buildAttachment())
		const second = await analyzer.analyze(buildAttachment())
		assert.equal(downloads, 1)
		assert.equal(first, second)
		analyzer.stop()
	})

	test('une image illisible garde son hash exact sans empreinte visuelle', async () => {
		const analyzer = createAttachmentAnalyzer({
			download: () => Promise.resolve(Buffer.from('pas une image')),
		})
		const result = await analyzer.analyze(buildAttachment())
		assert.equal(result.strength, 'hash')
		assert.equal(result.visualHash, null)
		analyzer.stop()
	})
})
