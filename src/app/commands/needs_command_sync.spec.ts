import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { buildHandlerIndex } from '../build_handler_index.ts'
import { registry } from '../registry.ts'
import { needsCommandSync } from './needs_command_sync.ts'

const local: unknown[] = buildHandlerIndex(registry)
	.allCommands()
	.map((command) => command.data.toJSON())

type Json = Record<string, unknown>

function isJson(value: unknown): value is Json {
	return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Simule la réponse de Discord : champs ajoutés, `required: false` omis. */
function asDiscordReturnsIt(value: unknown, index: number): unknown {
	if (Array.isArray(value)) {
		return value.map((item, itemIndex) => asDiscordReturnsIt(item, itemIndex))
	}
	if (!isJson(value)) {
		return value
	}
	const copy: Json = {}
	for (const [key, field] of Object.entries(value)) {
		if (!(key === 'required' && field === false)) {
			copy[key] = asDiscordReturnsIt(field, index)
		}
	}
	return copy
}

const registered: unknown[] = local.map((command, index) => {
	const base = asDiscordReturnsIt(command, index)
	return isJson(base)
		? {
				...base,
				id: `11111111111111111${index}`,
				application_id: '850813484680609855',
				version: `22222222222222222${index}`,
				nsfw: false,
				integration_types: [0],
				name_localizations: null,
				description_localizations: null,
			}
		: base
})

describe('needsCommandSync', () => {
	test('les commandes du registre sont nombreuses (garde-fou du test)', () => {
		assert.ok(local.length > 30)
	})

	test('rien à republier quand Discord a les mêmes commandes, avec ses champs en plus', () => {
		assert.equal(needsCommandSync(registered, local, 'global'), false)
	})

	test("l'ordre des commandes ne compte pas", () => {
		assert.equal(needsCommandSync([...registered].reverse(), local, 'global'), false)
	})

	test('une commande absente chez Discord impose de republier', () => {
		assert.equal(needsCommandSync(registered.slice(1), local, 'global'), true)
	})

	test('une commande en trop chez Discord impose de republier', () => {
		const extra = { type: 1, name: 'bans', description: 'Ancienne commande' }
		assert.equal(needsCommandSync([...registered, extra], local, 'global'), true)
	})

	test('une description modifiée impose de republier', () => {
		const [first, ...rest] = registered
		assert.ok(isJson(first))
		assert.equal(
			needsCommandSync([{ ...first, description: 'autre' }, ...rest], local, 'global'),
			true,
		)
	})

	test('une permission modifiée impose de republier', () => {
		const [first, ...rest] = registered
		assert.ok(isJson(first))
		const changed = { ...first, default_member_permissions: '8' }
		assert.equal(needsCommandSync([changed, ...rest], local, 'global'), true)
	})

	test('commandes de serveur : contexts renvoyé à null par Discord ne compte pas', () => {
		const guildScoped = registered.map((command) =>
			isJson(command) ? { ...command, contexts: null } : command,
		)
		assert.equal(needsCommandSync(guildScoped, local, 'guild'), false)
	})

	test('commandes globales : contexts différent impose de republier', () => {
		const withoutContexts = registered.map((command) =>
			isJson(command) ? { ...command, contexts: null } : command,
		)
		assert.equal(needsCommandSync(withoutContexts, local, 'global'), true)
	})

	test('une réponse illisible de Discord impose de republier', () => {
		assert.equal(needsCommandSync([{ inattendu: true }], local, 'global'), true)
	})
})
