import type { Interaction } from 'discord.js'
import type { HandlerIndex } from '../handler_index.ts'
import type { InteractionTarget } from './interaction_target.ts'

const IGNORED: InteractionTarget = { status: 'ignored' }
const UNKNOWN: InteractionTarget = { status: 'unknown' }

export function resolveInteractionTarget(
	interaction: Interaction<'cached'>,
	handlers: HandlerIndex,
): InteractionTarget {
	if (interaction.isChatInputCommand()) {
		const command = handlers.findSlash(interaction.commandName)
		return command
			? {
					status: 'found',
					targetType: 'command',
					targetId: command.data.name,
					permission: command.permission,
					run: (context) => command.execute(interaction, context),
				}
			: UNKNOWN
	}
	if (interaction.isUserContextMenuCommand()) {
		const command = handlers.findUserContext(interaction.commandName)
		return command
			? {
					status: 'found',
					targetType: 'command',
					targetId: command.data.name,
					permission: command.permission,
					run: (context) => command.execute(interaction, context),
				}
			: UNKNOWN
	}
	if (interaction.isMessageContextMenuCommand()) {
		const command = handlers.findMessageContext(interaction.commandName)
		return command
			? {
					status: 'found',
					targetType: 'command',
					targetId: command.data.name,
					permission: command.permission,
					run: (context) => command.execute(interaction, context),
				}
			: UNKNOWN
	}
	if (interaction.isAutocomplete()) {
		const command = handlers.findSlash(interaction.commandName)
		const autocomplete = command?.autocomplete
		return command && autocomplete
			? {
					status: 'found',
					targetType: 'command',
					targetId: command.data.name,
					permission: command.permission,
					run: (context) => autocomplete(interaction, context),
				}
			: IGNORED
	}
	if (interaction.isButton()) {
		const found = handlers.findButton(interaction.customId)
		// Un bouton inconnu est ignoré : il peut appartenir à un collecteur local à une commande.
		return found
			? {
					status: 'found',
					targetType: 'component',
					targetId: found.handler.prefix,
					permission: found.handler.permission,
					run: (context) => found.handler.execute(interaction, found.args, context),
				}
			: IGNORED
	}
	if (interaction.isStringSelectMenu()) {
		const found = handlers.findStringSelect(interaction.customId)
		return found
			? {
					status: 'found',
					targetType: 'component',
					targetId: found.handler.prefix,
					permission: found.handler.permission,
					run: (context) => found.handler.execute(interaction, found.args, context),
				}
			: IGNORED
	}
	if (interaction.isModalSubmit()) {
		const found = handlers.findModal(interaction.customId)
		return found
			? {
					status: 'found',
					targetType: 'component',
					targetId: found.handler.prefix,
					permission: found.handler.permission,
					run: (context) => found.handler.execute(interaction, found.args, context),
				}
			: UNKNOWN
	}
	return IGNORED
}
