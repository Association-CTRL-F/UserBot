import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { replySetupResult } from './reply_setup_result.ts'
import { RESET_ALL_KEYS } from './reset_all_keys.ts'
import { UnknownSettingError } from './unknown_setting_error.ts'
import { updateBotPresence } from './update_bot_presence.ts'

/** `/setup reset` : supprime une valeur en base (ou toutes) pour revenir à config.json. */
export async function handleSetupReset(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const requested = interaction.options.getString('cle', true)
	const stored = context.config.overrides.map((override) => override.key)
	const keys = requested === RESET_ALL_KEYS ? stored : stored.filter((key) => key === requested)
	if (keys.length === 0) {
		throw new UnknownSettingError(
			requested === RESET_ALL_KEYS
				? 'Aucune valeur en base : toute la configuration vient déjà de config.json.'
				: `Aucune valeur en base pour « ${requested} ».`,
		)
	}
	const before = context.config.current
	const after = await context.config.reset(keys, interaction.user.id)
	if (before.richPresenceText !== after.richPresenceText) {
		updateBotPresence(context)
	}
	await replySetupResult(
		interaction,
		`Valeur(s) remise(s) à celle de config.json :\n${keys.map((key) => `- \`${key}\``).join('\n')}`,
	)
}
