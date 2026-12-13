import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { SlashCommandBuilder } from 'discord.js'
import { buildHandlerIndex } from './build_handler_index.ts'
import { DuplicateHandlerError } from './duplicate_handler_error.ts'
import type { EventHandler } from './events/event_handler.ts'
import type { ComponentHandler } from './interactions/component_handler.ts'
import { defineButton } from './interactions/define_button.ts'
import { defineModal } from './interactions/define_modal.ts'
import { defineSlashCommand } from './interactions/slash_command.ts'
import type { SlashCommand } from './interactions/slash_command.ts'
import { registry } from './registry.ts'
import type { Registry } from './registry.ts'

function createCommand(name: string): SlashCommand {
	return defineSlashCommand({
		kind: 'slash',
		data: new SlashCommandBuilder().setName(name).setDescription('Test'),
		permission: null,
		execute: () => Promise.resolve(),
	})
}

function createButton(prefix: string, aliases: readonly string[] = []): ComponentHandler {
	return defineButton({
		kind: 'button',
		prefix,
		aliases,
		permission: null,
		execute: () => Promise.resolve(),
	})
}

function createModal(prefix: string): ComponentHandler {
	return defineModal({
		kind: 'modal',
		prefix,
		aliases: [],
		permission: null,
		execute: () => Promise.resolve(),
	})
}

function createEvent(name: string): EventHandler {
	return { name, register: () => undefined }
}

function createRegistry(overrides: Partial<Registry>): Registry {
	return { commands: [], components: [], events: [], ...overrides }
}

describe('buildHandlerIndex', () => {
	test('refuse deux commandes du même nom', () => {
		assert.throws(
			() =>
				buildHandlerIndex(
					createRegistry({ commands: [createCommand('a'), createCommand('a')] }),
				),
			DuplicateHandlerError,
		)
	})

	test('refuse un préfixe ou un alias de composant en doublon', () => {
		assert.throws(
			() =>
				buildHandlerIndex(
					createRegistry({ components: [createButton('vote'), createButton('vote')] }),
				),
			DuplicateHandlerError,
		)
		assert.throws(
			() =>
				buildHandlerIndex(
					createRegistry({
						components: [createButton('vote', ['yes']), createButton('autre', ['yes'])],
					}),
				),
			DuplicateHandlerError,
		)
	})

	test('autorise le même préfixe pour des types de composants différents', () => {
		assert.doesNotThrow(() =>
			buildHandlerIndex(
				createRegistry({ components: [createButton('x'), createModal('x')] }),
			),
		)
	})

	test('accepte plusieurs écouteurs du même évènement', () => {
		const index = buildHandlerIndex(
			createRegistry({ events: [createEvent('e'), createEvent('e')] }),
		)
		assert.equal(index.events.length, 2)
	})

	test('résout un composant par alias exact puis par préfixe avec ses arguments', () => {
		const index = buildHandlerIndex(
			createRegistry({ components: [createButton('vote', ['yes'])] }),
		)
		assert.deepEqual(index.findButton('yes')?.args, [])
		assert.deepEqual(index.findButton('vote:a:b')?.args, ['a', 'b'])
		assert.equal(index.findButton('inconnu'), undefined)
		assert.equal(index.findModal('vote:a'), undefined)
	})

	test('résout les commandes par type et par nom', () => {
		const index = buildHandlerIndex(createRegistry({ commands: [createCommand('ping')] }))
		assert.equal(index.findSlash('ping')?.data.name, 'ping')
		assert.equal(index.findSlash('absent'), undefined)
		assert.equal(index.findUserContext('ping'), undefined)
	})

	test('le registre réel se construit et chaque commande est sérialisable', () => {
		const index = buildHandlerIndex(registry)
		assert.equal(index.allCommands().length > 0, true)
		for (const command of index.allCommands()) {
			assert.doesNotThrow(() => command.data.toJSON())
		}
	})
})
