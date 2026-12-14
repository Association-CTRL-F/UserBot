import type {
	ButtonInteraction,
	ModalSubmitInteraction,
	StringSelectMenuInteraction,
} from 'discord.js'
import type { AppContext } from '../app_context.ts'

type ComponentBase = {
	/** Partie du customId avant le premier `:`. */
	readonly prefix: string
	/** customIds historiques (sans `:`) à router vers ce handler. */
	readonly aliases: readonly string[]
	readonly permission: bigint | null
}

export type ButtonHandler = ComponentBase & {
	readonly kind: 'button'
	readonly execute: (
		interaction: ButtonInteraction<'cached'>,
		args: readonly string[],
		context: AppContext,
	) => Promise<void>
}

export type ModalHandler = ComponentBase & {
	readonly kind: 'modal'
	readonly execute: (
		interaction: ModalSubmitInteraction<'cached'>,
		args: readonly string[],
		context: AppContext,
	) => Promise<void>
}

export type StringSelectHandler = ComponentBase & {
	readonly kind: 'string-select'
	readonly execute: (
		interaction: StringSelectMenuInteraction<'cached'>,
		args: readonly string[],
		context: AppContext,
	) => Promise<void>
}

export type ComponentHandler = ButtonHandler | ModalHandler | StringSelectHandler
