import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { planDeletedAttachments } from './plan_deleted_attachments.ts'

function attachment(name: string): { name: string; proxyUrl: string } {
	return { name, proxyUrl: `https://cdn.example/${name}` }
}

describe('planDeletedAttachments', () => {
	test('sépare les images des autres fichiers', () => {
		const plan = planDeletedAttachments([
			attachment('a.png'),
			attachment('b.pdf'),
			attachment('c.JPG'),
		])
		assert.deepEqual(
			plan.toDownload.map((item) => item.name),
			['a.png', 'c.JPG'],
		)
		assert.deepEqual(plan.listedNames, ['b.pdf'])
	})

	test('liste les images au-delà de la limite', () => {
		const images = Array.from({ length: 12 }, (_, index) => attachment(`i${index}.png`))
		const plan = planDeletedAttachments(images, 10)
		assert.equal(plan.toDownload.length, 10)
		assert.deepEqual(plan.listedNames, ['i10.png', 'i11.png'])
	})
})
