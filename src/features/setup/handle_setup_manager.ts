import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { applyManagerSetting } from './apply_manager_setting.ts'
import { describeListChange } from './describe_list_change.ts'
import { MANAGER_SETTING_CHOICES } from './manager_setting_choices.ts'
import { replySetupResult } from './reply_setup_result.ts'
import { resolveSettingChoice } from './resolve_setting_choice.ts'

export async function handleSetupManager(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const setting = resolveSettingChoice(
		MANAGER_SETTING_CHOICES,
		interaction.options.getString('type', true),
	)
	const raw = interaction.options.getString('salons', true)
	const before = context.config.current.guild.managers[setting.value]
	const after = await context.config.update(
		(current) => applyManagerSetting(current, setting.value, raw),
		interaction.user.id,
	)
	await replySetupResult(
		interaction,
		`Configuration enregistrée.\n${describeListChange(setting.name, before, after.guild.managers[setting.value])}`,
	)
}
