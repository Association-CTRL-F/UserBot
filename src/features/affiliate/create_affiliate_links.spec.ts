import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { AffiliateError } from './affiliate_error.ts'
import type { ApiKey } from './api_key_repository.ts'
import { createAffiliateLinks } from './create_affiliate_links.ts'

function buildKeys(key: ApiKey | null): { findByDiscordId: () => Promise<ApiKey | null> } {
	return { findByDiscordId: () => Promise.resolve(key) }
}

const allowed: ApiKey = { key: 'cle', rawPermissions: '["CREATE_URL"]' }

const shorten = (longUrl: string): Promise<string> =>
	Promise.resolve(`https://c.fr/${encodeURIComponent(new URL(longUrl).hostname)}`)

describe('createAffiliateLinks', () => {
	test('traite les liens dans l’ordre', async () => {
		const results = await createAffiliateLinks({
			discordId: '1',
			longUrls: ['https://a.fr', 'https://b.fr'],
			keys: buildKeys(allowed),
			shorten,
		})
		assert.deepEqual(results, [
			{ ok: true, longUrl: 'https://a.fr', shortUrl: 'https://c.fr/a.fr' },
			{ ok: true, longUrl: 'https://b.fr', shortUrl: 'https://c.fr/b.fr' },
		])
	})

	test('signale un lien invalide sans appeler l’API', async () => {
		let calls = 0
		const results = await createAffiliateLinks({
			discordId: '1',
			longUrls: ['pas un lien', 'javascript:alert(1)'],
			keys: buildKeys(allowed),
			shorten: (longUrl) => {
				calls += 1
				return shorten(longUrl)
			},
		})
		assert.equal(calls, 0)
		assert.deepEqual(
			results.map((result) => result.ok),
			[false, false],
		)
	})

	test('un échec de l’API n’empêche pas les liens suivants', async () => {
		const results = await createAffiliateLinks({
			discordId: '1',
			longUrls: ['https://a.fr', 'https://b.fr'],
			keys: buildKeys(allowed),
			shorten: (longUrl) =>
				longUrl.includes('a.fr')
					? Promise.reject(new AffiliateError('Quota dépassé'))
					: shorten(longUrl),
		})
		assert.deepEqual(results[0], {
			ok: false,
			longUrl: 'https://a.fr',
			reason: 'Quota dépassé',
		})
		assert.equal(results[1]?.ok, true)
	})

	test('refuse plus de 10 liens', async () => {
		await assert.rejects(
			createAffiliateLinks({
				discordId: '1',
				longUrls: Array.from({ length: 11 }, (_, index) => `https://a${index}.fr`),
				keys: buildKeys(allowed),
				shorten,
			}),
			/10 liens/,
		)
	})

	test('refuse un membre sans clé, sans permission ou aux permissions invalides', async () => {
		for (const key of [
			null,
			{ key: 'cle', rawPermissions: '["READ_URL"]' },
			{ key: 'cle', rawPermissions: 'cassé' },
		]) {
			await assert.rejects(
				createAffiliateLinks({
					discordId: '1',
					longUrls: ['https://a.fr'],
					keys: buildKeys(key),
					shorten,
				}),
				AffiliateError,
			)
		}
	})

	test('relance les erreurs inattendues', async () => {
		await assert.rejects(
			createAffiliateLinks({
				discordId: '1',
				longUrls: ['https://a.fr'],
				keys: buildKeys(allowed),
				shorten: () => Promise.reject(new Error('bug')),
			}),
			/bug/,
		)
	})
})
