import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { applyRoleSetting } from './apply_role_setting.ts'
import { describeIdChange } from './describe_id_change.ts'
import { replySetupResult } from './reply_setup_result.ts'
import { resolveSettingChoice } from './resolve_setting_choice.ts'
import { ROLE_SETTING_CHOICES } from './role_setting_choices.ts'

export async function handleSetupRole(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const setting = resolveSettingChoice(
		ROLE_SETTING_CHOICES,
		interaction.options.getString('type', true),
	)
	const role = interaction.options.getRole('role', true)
	const before = context.config.current.guild.roles[setting.value]
	const after = await context.config.update(
		(current) => applyRoleSetting(current, setting.value, role.id),
		interaction.user.id,
	)
	await replySetupResult(
		interaction,
		`Configuration enregistrée.\n${describeIdChange('role', setting.name, before, after.guild.roles[setting.value])}`,
	)
}
