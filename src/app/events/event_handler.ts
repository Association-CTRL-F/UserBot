import type { Client } from 'discord.js'
import type { AppContext } from '../app_context.ts'

export type EventHandler = {
	/** Nom de l'évènement discord.js écouté. */
	readonly name: string
	readonly register: (client: Client, context: AppContext) => void
}
