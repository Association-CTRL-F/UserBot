import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatAttachmentSummary } from './format_attachment_summary.ts'

describe('formatAttachmentSummary', () => {
	test('liste les fichiers', () => {
		assert.equal(formatAttachmentSummary(['a.pdf', 'b.zip']), '- a.pdf\n- b.zip')
	})

	test('tient dans 1024 caractères et résume le reste', () => {
		const names = Array.from(
			{ length: 100 },
			(_, index) => `fichier_${index}_${'x'.repeat(30)}.zip`,
		)
		const summary = formatAttachmentSummary(names)
		assert.ok(summary.length <= 1024)
		assert.match(summary, /… et \d+ autres$/)
	})
})
