import { PermissionFlagsBits } from 'discord.js'
import { defineModal } from '../../app/interactions/define_modal.ts'
import { assertValidTemplateKey } from './assert_valid_template_key.ts'
import { InvalidTemplateError } from './invalid_template_error.ts'
import { TemplateRepository } from './template_repository.ts'

/** customId `template-edit:<clé>` : enregistre le contenu saisi comme modèle du serveur. */
export const templateEditModal = defineModal({
	kind: 'modal',
	prefix: 'template-edit',
	aliases: [],
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, args, context) => {
		const [key = ''] = args
		assertValidTemplateKey(key)
		const content = interaction.fields.getTextInputValue('content').trim()
		if (content === '') {
			throw new InvalidTemplateError('Le contenu du modèle est vide 😕')
		}
		await new TemplateRepository(context.db.userbot).upsert({
			guildId: interaction.guildId,
			key,
			content,
			updatedBy: interaction.user.id,
		})
		await interaction.reply({ content: `Le modèle **${key}** a bien été enregistré 👌` })
	},
})
