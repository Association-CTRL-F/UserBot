import type { EmbedBuilder, Guild } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { buildSanctionDmEmbed } from '../build_sanction_dm_embed.ts'
import { resolveTemplateText } from '../resolve_template_text.ts'

/** Texte utilisé quand le modèle `warn` est absent de la base. */
const FALLBACK_DESCRIPTION =
	'Vous avez reçu un avertissement de la part de la modération du serveur. Merci de respecter le règlement.'

/** Message privé d'avertissement : modèle `warn` du serveur, ou texte par défaut, plus la raison. */
export async function buildWarnDm(
	context: AppContext,
	guild: Guild,
	reason: string,
): Promise<EmbedBuilder> {
	return buildSanctionDmEmbed({
		guild,
		title: 'Avertissement',
		description: await resolveTemplateText(context, guild.id, 'warn', FALLBACK_DESCRIPTION),
		fields: [{ name: 'Raison', value: reason }],
	})
}
