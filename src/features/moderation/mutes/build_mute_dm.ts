import type { EmbedBuilder, Guild } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { buildSanctionDmEmbed } from '../build_sanction_dm_embed.ts'
import { resolveTemplateText } from '../resolve_template_text.ts'
import { formatMinutesDuration } from './format_minutes_duration.ts'

/** Texte utilisé quand le modèle `mute` est absent de la base. */
const FALLBACK_DESCRIPTION =
	'Vous avez été rendu muet sur le serveur : vous ne pouvez plus écrire pendant la durée indiquée ci-dessous.'

/** Message privé de mute : modèle `mute` du serveur, ou texte par défaut, plus raison et durée. */
export async function buildMuteDm(
	context: AppContext,
	guild: Guild,
	reason: string,
	minutes: number,
): Promise<EmbedBuilder> {
	return buildSanctionDmEmbed({
		guild,
		title: 'Mute',
		description: await resolveTemplateText(context, guild.id, 'mute', FALLBACK_DESCRIPTION),
		fields: [
			{ name: 'Raison', value: reason },
			{ name: 'Durée', value: formatMinutesDuration(minutes) },
		],
	})
}
