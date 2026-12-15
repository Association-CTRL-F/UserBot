import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { applyChannelSetting } from './apply_channel_setting.ts'
import { CHANNEL_SETTING_CHOICES } from './channel_setting_choices.ts'
import { describeIdChange } from './describe_id_change.ts'
import { replySetupResult } from './reply_setup_result.ts'
import { resolveSettingChoice } from './resolve_setting_choice.ts'

export async function handleSetupChannel(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const setting = resolveSettingChoice(
		CHANNEL_SETTING_CHOICES,
		interaction.options.getString('type', true),
	)
	const channel = interaction.options.getChannel('salon', true)
	const before = context.config.current.guild.channels[setting.value]
	const after = await context.config.update(
		(current) => applyChannelSetting(current, setting.value, channel.id),
		interaction.user.id,
	)
	await replySetupResult(
		interaction,
		`Configuration enregistrée.\n${describeIdChange('channel', setting.name, before, after.guild.channels[setting.value])}`,
	)
}
