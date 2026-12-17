import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { replySetupResult } from './reply_setup_result.ts'
import { updateBotPresence } from '../../shared/update_bot_presence.ts'

/** `/setup reset` : supprime la configuration en base, config.json redevient la référence. */
export async function handleSetupReset(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	if (context.config.origin.kind === 'file') {
		await replySetupResult(
			interaction,
			'Aucune configuration en base : config.json est déjà la référence.',
		)
		return
	}
	const before = context.config.current
	const after = await context.config.reset(interaction.user.id)
	if (before.richPresenceText !== after.richPresenceText) {
		updateBotPresence(context)
	}
	await replySetupResult(
		interaction,
		'Configuration en base supprimée : le bot utilise de nouveau config.json.',
	)
}
