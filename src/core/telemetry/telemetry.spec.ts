import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { discordRequestName } from './discord_request_name.ts'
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

describe('discordRequestName', () => {
	test("nomme une route de l'API Discord sans identifiants ni jetons", () => {
		assert.equal(
			discordRequestName(
				'POST',
				'https://discord.com',
				'/api/v10/channels/123456789012345678/messages',
			),
			'POST /channels/:id/messages',
		)
		assert.equal(
			discordRequestName(
				'PUT',
				'https://discord.com',
				'/api/v10/channels/123456789012345678/messages/223456789012345678/reactions/%F0%9F%9A%A8/@me',
			),
			'PUT /channels/:id/messages/:id/reactions/:emoji/@me',
		)
		assert.equal(
			discordRequestName(
				'POST',
				'https://discord.com',
				'/api/v10/interactions/123456789012345678/aW50ZXJhY3Rpb24/callback?with_response=true',
			),
			'POST /interactions/:id/:token/callback',
		)
		assert.equal(
			discordRequestName(
				'PATCH',
				'https://discord.com',
				'/api/v10/webhooks/111111111111111111/tok/messages/%40original',
			),
			'PATCH /webhooks/:id/:token/messages/@original',
		)
	})

	test("donne l'hôte pour un autre service", () => {
		assert.equal(
			discordRequestName('GET', 'https://cdn.example.com', '/a.png'),
			'GET cdn.example.com',
		)
	})
})
