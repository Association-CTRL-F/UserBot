import { EmbedBuilder, MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { splitMessageText } from '../templates/split_message_text.ts'
import { describeConfigOverrides } from './describe_config_overrides.ts'

/** Taille maximale du JSON par embed, en laissant de la place aux délimiteurs du bloc de code. */
const CHUNK_LENGTH = 3900

export async function handleSetupView(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const json = JSON.stringify(context.config.current, null, 2)
	const configEmbeds = splitMessageText(json, CHUNK_LENGTH).map((chunk, index) =>
		new EmbedBuilder()
			.setColor('#C27C0E')
			.setDescription(`\`\`\`json\n${chunk}\n\`\`\``)
			.setTitle(
				index === 0 ? 'Configuration du bot' : `Configuration du bot (suite ${index})`,
			),
	)
	const overrideEmbeds = splitMessageText(
		describeConfigOverrides(context.config.overrides),
		CHUNK_LENGTH,
	).map((chunk, index) =>
		new EmbedBuilder()
			.setColor('#C27C0E')
			.setDescription(chunk)
			.setTitle(index === 0 ? 'Valeurs en base' : `Valeurs en base (suite ${index})`),
	)
	const embeds = [...configEmbeds, ...overrideEmbeds]
	const [first, ...others] = embeds
	if (first === undefined) {
		return
	}
	await interaction.reply({ embeds: [first], flags: MessageFlags.Ephemeral })
	for (const embed of others) {
		await interaction.followUp({ embeds: [embed], flags: MessageFlags.Ephemeral })
	}
}
