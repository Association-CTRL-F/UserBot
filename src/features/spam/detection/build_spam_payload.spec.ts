import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { AttachmentAnalysis } from './attachment_analysis.ts'
import { buildSpamPayload } from './build_spam_payload.ts'

function buildAnalysis(overrides: Partial<AttachmentAnalysis> = {}): AttachmentAnalysis {
	return {
		fingerprint: 'image-hash:aaa',
		exactHash: 'aaa',
		metaFingerprint: 'image-meta:1:image/png:10:10',
		visualHash: '0101',
		isImage: true,
		strength: 'hash',
		...overrides,
	}
}

describe('buildSpamPayload', () => {
	test('sans pièce jointe', () => {
		const payload = buildSpamPayload('Bonjour À tous', [])
		assert.equal(payload.text, 'bonjour a tous')
		assert.equal(payload.attachmentCount, 0)
		assert.equal(payload.hasAttachments, false)
		assert.equal(payload.hasImageAttachments, false)
		assert.equal(payload.attachmentSignature, '')
	})

	test('trie les empreintes et sépare images et fichiers', () => {
		const payload = buildSpamPayload('', [
			buildAnalysis({ fingerprint: 'image-hash:zzz', exactHash: 'zzz' }),
			buildAnalysis({
				fingerprint: 'file-hash:bbb',
				exactHash: 'bbb',
				isImage: false,
				visualHash: null,
			}),
			buildAnalysis({ fingerprint: 'image-hash:aaa', exactHash: 'aaa' }),
		])
		assert.deepEqual(payload.attachmentFingerprints, [
			'file-hash:bbb',
			'image-hash:aaa',
			'image-hash:zzz',
		])
		assert.equal(payload.attachmentSignature, 'file-hash:bbb|image-hash:aaa|image-hash:zzz')
		assert.deepEqual(payload.attachmentExactHashes, ['aaa', 'bbb', 'zzz'])
		assert.equal(payload.imageAttachmentCount, 2)
		assert.equal(payload.nonImageAttachmentCount, 1)
		assert.deepEqual(payload.imageVisualHashes, ['0101', '0101'])
	})

	test('ignore les hashes et empreintes visuelles absents', () => {
		const payload = buildSpamPayload('', [
			buildAnalysis({ exactHash: null, visualHash: null, fingerprint: 'image-meta:x' }),
		])
		assert.deepEqual(payload.attachmentExactHashes, [])
		assert.deepEqual(payload.imageVisualHashes, [])
		assert.equal(payload.hasImageAttachments, true)
	})
})
