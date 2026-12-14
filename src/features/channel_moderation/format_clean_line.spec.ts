import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { formatCleanLine } from './format_clean_line.ts'
import type { CleanLineInput } from './format_clean_line.ts'

function build(overrides: Partial<CleanLineInput> = {}): CleanLineInput {
	return {
		createdAt: new Date('2024-01-01T00:00:00.000Z'),
		authorId: '42',
		content: 'salut',
		attachmentNames: [],
		embedCount: 0,
		...overrides,
	}
}

describe('formatCleanLine', () => {
	test('message texte', () => {
		assert.equal(formatCleanLine(build()), '<t:1704067200> <@42>: salut')
	})

	test('message composé uniquement de fichiers', () => {
		assert.equal(
			formatCleanLine(build({ content: '', attachmentNames: ['a.png', 'b.pdf'] })),
			'<t:1704067200> <@42>: [Fichiers : a.png, b.pdf]',
		)
		assert.match(
			formatCleanLine(build({ content: '', attachmentNames: ['a.png'] })),
			/\[Fichier : a\.png\]$/,
		)
	})

	test('texte et fichiers', () => {
		assert.match(
			formatCleanLine(build({ attachmentNames: ['a.png'] })),
			/salut \[Fichier : a\.png\]$/,
		)
	})

	test('message vide', () => {
		assert.match(formatCleanLine(build({ content: '  ' })), /\[Aucun contenu texte\]$/)
		assert.match(formatCleanLine(build({ content: '', embedCount: 1 })), /\[Embed\]$/)
	})
})
