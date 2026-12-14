import type { Message } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'

/** `stop` : le message a été consommé (supprimé, commande exécutée…), les étapes suivantes sont sautées. */
export type MessageStepOutcome = 'continue' | 'stop'

/** Une étape du traitement des nouveaux messages du serveur, exécutée dans l'ordre du pipeline. */
export type MessageStep = {
	readonly name: string
	readonly run: (message: Message<true>, context: AppContext) => Promise<MessageStepOutcome>
}
