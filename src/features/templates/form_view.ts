import { MessageFlags } from 'discord.js'
import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { splitMessageText } from './split_message_text.ts'
import { TemplateNotFoundError } from './template_not_found_error.ts'
import { TemplateRepository } from './template_repository.ts'

/** Prévisualise le modèle tel qu'il serait envoyé (éphémère, sans aucune mention active). */
export async function formView(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const key = interaction.options.getString('cle', true).trim()
	const template = await new TemplateRepository(context.db.userbot).get(interaction.guildId, key)
	if (template === null) {
		throw new TemplateNotFoundError(`Le modèle **${key}** n'existe pas 😕`)
	}
	const origin = template.isGlobalDefault ? 'modèle par défaut' : 'modifié sur ce serveur'
	const chunks = splitMessageText(template.content)
	const options = { flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } } as const
	await interaction.reply({ ...options, content: `Modèle **${key}** (${origin}) :` })
	for (const chunk of chunks) {
		await interaction.followUp({ ...options, content: chunk })
	}
}
