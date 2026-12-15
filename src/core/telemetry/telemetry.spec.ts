import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { redactDiscordUrl } from './redact_discord_url.ts'
import { toLogAttributes } from './to_log_attributes.ts'
import { withSpan } from './with_span.ts'

describe('redactDiscordUrl', () => {
	test("masque les jetons d'interaction et de webhook", () => {
		assert.equal(
			redactDiscordUrl(
				'https://discord.com/api/v10/interactions/1234567890/aW50ZXJhY3Rpb24.abc/callback?with_response=true',
			),
			'https://discord.com/api/v10/interactions/1234567890/:token/callback?with_response=true',
		)
		assert.equal(
			redactDiscordUrl('/api/v10/webhooks/111/tok-en_42/messages/@original'),
			'/api/v10/webhooks/111/:token/messages/@original',
		)
	})

	test('laisse les autres routes intactes', () => {
		const url = 'https://discord.com/api/v10/channels/123/messages/456'
		assert.equal(redactDiscordUrl(url), url)
	})
})

describe('toLogAttributes', () => {
	test('garde les valeurs simples, sérialise le reste, ignore les absentes', () => {
		assert.deepEqual(
			toLogAttributes({
				text: 'a',
				count: 2,
				ok: true,
				big: 10n,
				nested: { code: 'E' },
				empty: null,
				missing: undefined,
			}),
			{ text: 'a', count: 2, ok: true, big: '10', nested: '{"code":"E"}' },
		)
	})
})

describe('withSpan (sans SDK démarré)', () => {
	test('renvoie la valeur de la fonction', async () => {
		assert.equal(await withSpan('test', {}, () => Promise.resolve(42)), 42)
	})

	test("relance l'erreur de la fonction", async () => {
		await assert.rejects(
			withSpan('test', {}, () => Promise.reject(new Error('boum'))),
			/boum/,
		)
	})
})
