import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { assertValidTemplateKey } from './assert_valid_template_key.ts'
import { buildTemplateModal } from './build_template_modal.ts'
import { TemplateNotFoundError } from './template_not_found_error.ts'
import { TemplateRepository } from './template_repository.ts'

/** Ouvre le formulaire d'édition prérempli ; le modèle global sert de base s'il n'est pas encore modifié. */
export async function formEdit(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const key = interaction.options.getString('cle', true).trim()
	assertValidTemplateKey(key)
	const template = await new TemplateRepository(context.db.userbot).get(interaction.guildId, key)
	if (template === null) {
		throw new TemplateNotFoundError(`Le modèle **${key}** n'existe pas 😕`)
	}
	await interaction.showModal(
		buildTemplateModal({
			customId: buildCustomId('template-edit', key),
			title: `Modification du modèle ${key}`.slice(0, 45),
			prefill: template.content,
		}),
	)
}
