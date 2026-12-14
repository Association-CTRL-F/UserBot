import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { splitTranscriptLines } from './split_transcript_lines.ts'

describe('splitTranscriptLines', () => {
	test('un seul bloc si tout tient', () => {
		assert.deepEqual(splitTranscriptLines(['a', 'b'], 10), ['a\nb'])
	})

	test('coupe entre les lignes sans dépasser la limite', () => {
		const chunks = splitTranscriptLines(['aaaa', 'bbbb', 'cccc'], 9)
		assert.deepEqual(chunks, ['aaaa\nbbbb', 'cccc'])
	})

	test('tronque une ligne trop longue', () => {
		const chunk = splitTranscriptLines(['x'.repeat(50)], 20).join('')
		assert.equal(chunk.length, 20)
		assert.ok(chunk.endsWith(' [...]'))
	})

	test('aucune ligne : aucun bloc', () => {
		assert.deepEqual(splitTranscriptLines([], 10), [])
	})
})
