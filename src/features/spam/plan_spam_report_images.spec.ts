import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { planSpamReportImages } from './plan_spam_report_images.ts'

function image(name: string, content: string) {
	return { name, buffer: Buffer.from(content) }
}

describe('planSpamReportImages', () => {
	test('garde toutes les images différentes, dans l’ordre', () => {
		const plan = planSpamReportImages([
			image('capture 1.PNG', 'a'),
			image('capture 2.jpg', 'b'),
			image('capture 3.webp', 'c'),
		])
		assert.deepEqual(
			plan.images.map((kept) => kept.fileName),
			['spam-1.png', 'spam-2.jpg', 'spam-3.webp'],
		)
		assert.equal(plan.droppedCount, 0)
	})

	test('la même image repostée dans chaque salon n’est jointe qu’une fois', () => {
		const plan = planSpamReportImages([
			image('scam.png', 'a'),
			image('scam.png', 'a'),
			image('autre.png', 'b'),
			image('scam.png', 'a'),
		])
		assert.deepEqual(
			plan.images.map((kept) => kept.buffer.toString()),
			['a', 'b'],
		)
		assert.equal(plan.droppedCount, 0)
	})

	test('ignore les images indisponibles', () => {
		const plan = planSpamReportImages([{ name: 'x.png', buffer: null }, image('y.png', 'y')])
		assert.deepEqual(
			plan.images.map((kept) => kept.fileName),
			['spam-1.png'],
		)
		assert.equal(plan.droppedCount, 0)
	})

	test('compte les images différentes écartées par le nombre de fichiers', () => {
		const downloads = ['a', 'b', 'c', 'd', 'c'].map((content) =>
			image(`${content}.png`, content),
		)
		const plan = planSpamReportImages(downloads, { maxFiles: 2, maxTotalBytes: 100 })
		assert.equal(plan.images.length, 2)
		assert.equal(plan.droppedCount, 2)
	})

	test('compte les images écartées par le poids total, et garde celles qui tiennent', () => {
		const heavy = [image('1.png', 'xxxx'), image('2.png', 'yyyy'), image('3.png', 'z')]
		const plan = planSpamReportImages(heavy, { maxFiles: 10, maxTotalBytes: 5 })
		assert.deepEqual(
			plan.images.map((kept) => kept.buffer.toString()),
			['xxxx', 'z'],
		)
		assert.equal(plan.droppedCount, 1)
	})

	test('joint une image non réduite de 11 Mo avec les limites par défaut', () => {
		const original = { name: 'capture.png', buffer: Buffer.alloc(11 * 1024 * 1024, 1) }
		const plan = planSpamReportImages([
			original,
			{ name: 'b.png', buffer: Buffer.alloc(10 * 1024 * 1024, 2) },
		])
		assert.equal(plan.images.length, 1)
		assert.equal(plan.droppedCount, 1)
	})

	test('une extension douteuse devient .png', () => {
		const [kept] = planSpamReportImages([image('sans-extension', 'a')]).images
		assert.equal(kept?.fileName, 'spam-1.png')
	})
})
