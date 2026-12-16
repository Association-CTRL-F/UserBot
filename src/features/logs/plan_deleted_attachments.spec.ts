import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatFileSize } from './format_file_size.ts'
import { planDeletedAttachments } from './plan_deleted_attachments.ts'
import type { DeletedAttachment } from './plan_deleted_attachments.ts'

const MIB = 1024 * 1024
const LIMITS = { maxFiles: 10, maxFileBytes: 20 * MIB, maxTotalBytes: 20 * MIB }

function attachment(name: string, size = 1000): DeletedAttachment {
	return { name, proxyUrl: `https://cdn.example/${name}`, size }
}

describe('planDeletedAttachments', () => {
	test('sépare les images des autres fichiers', () => {
		const plan = planDeletedAttachments(
			[attachment('a.png'), attachment('b.pdf'), attachment('c.JPG')],
			LIMITS,
		)
		assert.deepEqual(
			plan.toDownload.map((item) => item.name),
			['a.png', 'c.JPG'],
		)
		assert.deepEqual(plan.listedNames, ['b.pdf'])
	})

	test('rejoint une capture de 11 Mo, sous la limite de Discord', () => {
		const plan = planDeletedAttachments([attachment('capture.png', 10_960_905)], LIMITS)
		assert.equal(plan.toDownload.length, 1)
		assert.deepEqual(plan.listedNames, [])
	})

	test('liste une image trop lourde avec sa taille, sans la télécharger', () => {
		const plan = planDeletedAttachments([attachment('enorme.png', 25 * MIB)], LIMITS)
		assert.equal(plan.toDownload.length, 0)
		assert.deepEqual(plan.listedNames, ['enorme.png (25,0 Mo, trop lourde)'])
	})

	test("liste les images au-delà du nombre ou du budget total d'un envoi", () => {
		const images = Array.from({ length: 12 }, (_, index) => attachment(`i${index}.png`))
		assert.deepEqual(planDeletedAttachments(images, LIMITS).listedNames, [
			"i10.png (limite d'envoi atteinte)",
			"i11.png (limite d'envoi atteinte)",
		])
		const plan = planDeletedAttachments(
			[
				attachment('a.png', 12 * MIB),
				attachment('b.png', 12 * MIB),
				attachment('c.png', 5 * MIB),
			],
			LIMITS,
		)
		assert.deepEqual(
			plan.toDownload.map((item) => item.name),
			['a.png', 'c.png'],
		)
		assert.deepEqual(plan.listedNames, ["b.png (limite d'envoi atteinte)"])
	})
})

describe('formatFileSize', () => {
	test('affiche des Mo avec une décimale à la française, ou des Ko', () => {
		assert.equal(formatFileSize(10_960_905), '10,5 Mo')
		assert.equal(formatFileSize(1536), '2 Ko')
		assert.equal(formatFileSize(10), '1 Ko')
	})
})
