import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { AffiliateError } from './affiliate_error.ts'
import { createShortUrl } from './create_short_url.ts'

function fakeFetch(body: unknown, status = 200): typeof fetch {
	return () =>
		Promise.resolve(
			new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
		)
}

describe('createShortUrl', () => {
	test('renvoie le lien court et envoie la clé dans Authorization', async () => {
		const calls: (RequestInit | undefined)[] = []
		const fetcher: typeof fetch = (_url, init) => {
			calls.push(init)
			return Promise.resolve(
				new Response(JSON.stringify({ data: { short_url: 'https://c.fr/abc' } })),
			)
		}
		const result = await createShortUrl({
			longUrl: 'https://exemple.fr',
			apiKey: 'cle',
			fetcher,
		})
		assert.equal(result, 'https://c.fr/abc')
		const [sent] = calls
		assert.ok(sent)
		assert.equal(sent.body, JSON.stringify({ long_url: 'https://exemple.fr' }))
		assert.deepEqual(sent.headers, {
			'Content-Type': 'application/json',
			Authorization: 'cle',
		})
	})

	test('relaie le message de l’API en cas d’erreur', async () => {
		await assert.rejects(
			createShortUrl({
				longUrl: 'https://exemple.fr',
				apiKey: 'cle',
				fetcher: fakeFetch({ status_message: 'Quota dépassé' }, 429),
			}),
			(error: unknown) =>
				error instanceof AffiliateError && error.message === 'Quota dépassé',
		)
	})

	test('refuse une réponse qui n’est pas du JSON', async () => {
		await assert.rejects(
			createShortUrl({
				longUrl: 'https://exemple.fr',
				apiKey: 'cle',
				fetcher: fakeFetch('<html>'),
			}),
			/Réponse invalide/,
		)
	})

	test('refuse une réponse sans lien court', async () => {
		await assert.rejects(
			createShortUrl({
				longUrl: 'https://exemple.fr',
				apiKey: 'cle',
				fetcher: fakeFetch({ data: {} }),
			}),
			AffiliateError,
		)
	})

	test('convertit une erreur réseau en AffiliateError', async () => {
		const fetcher: typeof fetch = () => Promise.reject(new TypeError('réseau'))
		await assert.rejects(
			createShortUrl({ longUrl: 'https://exemple.fr', apiKey: 'cle', fetcher }),
			AffiliateError,
		)
	})
})
