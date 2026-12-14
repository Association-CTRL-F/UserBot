import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { AffiliateLinkResult } from './affiliate_link_result.ts'
import { formatAffiliateReplies } from './format_affiliate_replies.ts'

describe('formatAffiliateReplies', () => {
	test('une ligne par lien, succès entre chevrons', () => {
		const results: AffiliateLinkResult[] = [
			{ ok: true, longUrl: 'https://a.fr', shortUrl: 'https://c.fr/a' },
			{ ok: false, longUrl: 'https://b.fr', reason: 'Quota dépassé' },
		]
		assert.deepEqual(formatAffiliateReplies(results), [
			'<https://c.fr/a>\n❌ https://b.fr : Quota dépassé',
		])
	})

	test('découpe en messages de 2000 caractères au plus', () => {
		const results: AffiliateLinkResult[] = Array.from({ length: 10 }, (_, index) => ({
			ok: false,
			longUrl: `https://a.fr/${index}`,
			reason: 'x'.repeat(500),
		}))
		const messages = formatAffiliateReplies(results)
		assert.ok(messages.length > 1)
		assert.ok(messages.every((message) => message.length <= 2000))
		assert.equal(messages.join('\n').split('\n').length, 10)
	})

	test('aucun résultat, aucun message', () => {
		assert.deepEqual(formatAffiliateReplies([]), [])
	})
})
