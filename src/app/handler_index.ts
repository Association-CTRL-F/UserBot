import type { EventHandler } from './events/event_handler.ts'
import type { CommandDefinition } from './interactions/command_definition.ts'
import type {
	ButtonHandler,
	ComponentHandler,
	ModalHandler,
	StringSelectHandler,
} from './interactions/component_handler.ts'
import type { MessageContextMenuCommand } from './interactions/message_context_menu_command.ts'
import { parseCustomId } from './interactions/parse_custom_id.ts'
import type { SlashCommand } from './interactions/slash_command.ts'
import type { UserContextMenuCommand } from './interactions/user_context_menu_command.ts'

export type ResolvedComponent<THandler extends ComponentHandler> = {
	readonly handler: THandler
	readonly args: readonly string[]
}

/** Tables de recherche construites une fois depuis le registre. */
export class HandlerIndex {
	readonly events: readonly EventHandler[]
	readonly #commands: ReadonlyMap<string, CommandDefinition>
	readonly #components: ReadonlyMap<string, ComponentHandler>

	constructor(
		commands: ReadonlyMap<string, CommandDefinition>,
		components: ReadonlyMap<string, ComponentHandler>,
		events: readonly EventHandler[],
	) {
		this.#commands = commands
		this.#components = components
		this.events = events
	}

	/** Toutes les commandes, pour le déploiement. */
	allCommands(): readonly CommandDefinition[] {
		return [...this.#commands.values()]
	}

	findSlash(name: string): SlashCommand | undefined {
		const command = this.#commands.get(`slash:${name}`)
		return command?.kind === 'slash' ? command : undefined
	}

	findUserContext(name: string): UserContextMenuCommand | undefined {
		const command = this.#commands.get(`user-context:${name}`)
		return command?.kind === 'user-context' ? command : undefined
	}

	findMessageContext(name: string): MessageContextMenuCommand | undefined {
		const command = this.#commands.get(`message-context:${name}`)
		return command?.kind === 'message-context' ? command : undefined
	}

	findButton(customId: string): ResolvedComponent<ButtonHandler> | undefined {
		const found = this.#findComponent('button', customId)
		return found?.handler.kind === 'button'
			? { handler: found.handler, args: found.args }
			: undefined
	}

	findModal(customId: string): ResolvedComponent<ModalHandler> | undefined {
		const found = this.#findComponent('modal', customId)
		return found?.handler.kind === 'modal'
			? { handler: found.handler, args: found.args }
			: undefined
	}

	findStringSelect(customId: string): ResolvedComponent<StringSelectHandler> | undefined {
		const found = this.#findComponent('string-select', customId)
		return found?.handler.kind === 'string-select'
			? { handler: found.handler, args: found.args }
			: undefined
	}

	/** Correspondance exacte d'abord (alias historiques), puis par préfixe avant le premier `:`. */
	#findComponent(
		kind: ComponentHandler['kind'],
		customId: string,
	): ResolvedComponent<ComponentHandler> | undefined {
		const exact = this.#components.get(`${kind}:${customId}`)
		if (exact) {
			return { handler: exact, args: [] }
		}
		const parsed = parseCustomId(customId)
		const byPrefix = this.#components.get(`${kind}:${parsed.prefix}`)
		return byPrefix ? { handler: byPrefix, args: parsed.args } : undefined
	}
}
