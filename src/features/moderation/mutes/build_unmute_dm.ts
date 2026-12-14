import type { EmbedBuilder, Guild } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { buildSanctionDmEmbed } from '../build_sanction_dm_embed.ts'
import { resolveTemplateText } from '../resolve_template_text.ts'

/** Texte utilisé quand le modèle `unmute` est absent de la base. */
const FALLBACK_DESCRIPTION = 'Vous pouvez de nouveau écrire sur le serveur.'

/** Message privé de fin de mute : modèle `unmute` du serveur, ou texte par défaut. */
export async function buildUnmuteDm(context: AppContext, guild: Guild): Promise<EmbedBuilder> {
	return buildSanctionDmEmbed({
		guild,
		title: 'Mute terminé',
		description: await resolveTemplateText(context, guild.id, 'unmute', FALLBACK_DESCRIPTION),
	})
}
