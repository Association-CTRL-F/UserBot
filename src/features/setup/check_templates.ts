import type { AppContext } from '../../app/app_context.ts'
import { TemplateRepository } from '../templates/template_repository.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'
import { findMissingTemplateKeys } from './find_missing_template_keys.ts'

const LABEL = 'Modèles de messages'

/** Vérifie que chaque modèle utilisé par le bot existe (surcharge du serveur ou modèle global). */
export async function checkTemplates(context: AppContext): Promise<DiagnosticLine> {
	try {
		const templates = await new TemplateRepository(context.db.userbot).list(
			context.config.current.guild.GUILD_ID,
		)
		const missing = findMissingTemplateKeys(templates.map((template) => template.key))
		if (missing.length === 0) {
			return { status: 'ok', label: LABEL }
		}
		return {
			status: 'warning',
			label: `${LABEL} manquants (repli intégré pour certains)`,
			detail: missing.join(', '),
		}
	} catch (error) {
		return {
			status: 'error',
			label: LABEL,
			detail: error instanceof Error ? error.message : String(error),
		}
	}
}
