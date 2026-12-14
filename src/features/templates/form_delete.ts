import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { TemplateNotFoundError } from './template_not_found_error.ts'
import { TemplateRepository } from './template_repository.ts'

/** Supprime la surcharge du serveur ; le modèle global par défaut ne peut pas être supprimé. */
export async function formDelete(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const key = interaction.options.getString('cle', true).trim()
	const repository = new TemplateRepository(context.db.userbot)
	if (await repository.delete(interaction.guildId, key)) {
		const fallback = await repository.get(interaction.guildId, key)
		await interaction.reply({
			content:
				fallback === null
					? `Le modèle **${key}** a bien été supprimé 👌`
					: `Le modèle **${key}** a été rétabli au modèle par défaut 👌`,
		})
		return
	}
	const existing = await repository.get(interaction.guildId, key)
	throw new TemplateNotFoundError(
		existing === null
			? `Le modèle **${key}** n'existe pas 😕`
			: `Le modèle **${key}** n'a pas été modifié sur ce serveur : le modèle par défaut ne peut pas être supprimé 😕`,
	)
}
