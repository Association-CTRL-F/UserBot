import type { AppContext } from '../../app/app_context.ts'
import { TemplateRepository } from '../templates/template_repository.ts'

/**
 * Texte d'un modèle de message du serveur, ou `fallback` s'il est absent, vide ou illisible :
 * un modèle manquant ne doit jamais bloquer une sanction.
 */
export async function resolveTemplateText(
	context: AppContext,
	guildId: string,
	key: string,
	fallback: string,
): Promise<string> {
	try {
		const template = await new TemplateRepository(context.db.userbot).get(guildId, key)
		return template !== null && template.content.trim() !== '' ? template.content : fallback
	} catch (error) {
		context.logger.warn({ error, guildId, key }, 'Lecture du modèle de message impossible')
		return fallback
	}
}
