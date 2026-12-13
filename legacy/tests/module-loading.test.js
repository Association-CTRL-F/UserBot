import test from 'node:test'
import assert from 'node:assert/strict'
import { Collection } from 'discord.js'
import loadButtons from '../src/buttons/loader.js'
import loadModals from '../src/modals/loader.js'
import loadSelectMenus from '../src/select-menus/loader.js'
import loadEvents from '../src/events/loader.js'
import { loadSlashCommands } from '../src/slash-commands/loader.js'

test('tous les modules Discord se chargent sans doublon', async () => {
	const registeredEvents = []
	const client = {
		commands: new Collection(),
		contextmenus: new Collection(),
		buttons: new Collection(),
		modals: new Collection(),
		selectmenus: new Collection(),
		commandsCategories: new Map(),
		buttonsCategories: new Map(),
		modalsCategories: new Map(),
		selectMenusCategories: new Map(),
		on: (name) => registeredEvents.push(name),
		once: (name) => registeredEvents.push(name),
	}

	const payload = await loadSlashCommands(client)
	await loadButtons(client)
	await loadModals(client)
	await loadSelectMenus(client)
	await loadEvents(client)

	assert.equal(payload.length, client.commands.size + client.contextmenus.size)
	assert.ok(client.commands.size > 0)
	assert.ok(client.buttons.size > 0)
	assert.ok(client.modals.size > 0)
	assert.ok(client.selectmenus.size > 0)
	assert.equal(new Set(registeredEvents).size, registeredEvents.length)
})
