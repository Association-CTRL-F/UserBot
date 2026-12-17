import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { applyBotSetting } from './apply_bot_setting.ts'
import type { BotSettingInput } from './apply_bot_setting.ts'
import { describeBotChange } from './describe_bot_change.ts'
import { replySetupResult } from './reply_setup_result.ts'
import { updateBotPresence } from '../../shared/update_bot_presence.ts'

export async function handleSetupBot(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const input: BotSettingInput = {
		presence: interaction.options.getString('presence'),
		prefix: interaction.options.getString('prefixe'),
		timeoutJoin: interaction.options.getString('timeout_join'),
		timezone: interaction.options.getString('fuseau'),
	}
	if (Object.values(input).every((value) => value === null)) {
		await replySetupResult(interaction, 'Aucune valeur fournie.')
		return
	}
	const before = context.config.current
	const after = await context.config.update(
		(current) => applyBotSetting(current, input),
		interaction.user.id,
	)
	if (before.richPresenceText !== after.richPresenceText) {
		updateBotPresence(context)
	}
	const lines = describeBotChange(before, after)
	await replySetupResult(
		interaction,
		lines.length === 0
			? 'Aucun changement : les valeurs fournies sont déjà celles en place.'
			: `Configuration enregistrée.\n${lines.join('\n')}`,
	)
}
