import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { buildCustomId } from '../../app/interactions/build_custom_id.ts'
import { assertValidTemplateKey } from './assert_valid_template_key.ts'
import { buildTemplateModal } from './build_template_modal.ts'
import { InvalidTemplateError } from './invalid_template_error.ts'
import { TemplateRepository } from './template_repository.ts'

/** Ouvre un formulaire vide pour une nouvelle clé ; une clé existante se modifie avec `edit`. */
export async function formCreate(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const key = interaction.options.getString('cle', true).trim()
	assertValidTemplateKey(key)
	if ((await new TemplateRepository(context.db.userbot).get(interaction.guildId, key)) !== null) {
		throw new InvalidTemplateError(
			`Le modèle **${key}** existe déjà, utilise \`/form edit\` pour le modifier 😕`,
		)
	}
	await interaction.showModal(
		buildTemplateModal({
			customId: buildCustomId('template-edit', key),
			title: `Nouveau modèle ${key}`.slice(0, 45),
			prefill: null,
		}),
	)
}
