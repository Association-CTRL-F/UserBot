import type { EmbedBuilder, Guild } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { buildSanctionDmEmbed } from '../build_sanction_dm_embed.ts'
import { resolveTemplateText } from '../resolve_template_text.ts'

/** Texte utilisé quand le modèle `ban` est absent de la base. */
const FALLBACK_DESCRIPTION = `**Vous avez été banni du serveur**
Si vous estimez que cette sanction est illégitime, vous pouvez effectuer une demande de levée de bannissement que nous étudierons à l'adresse https://moderation.ctrl-f.info`

/** Message privé de bannissement : modèle `ban` du serveur, ou texte par défaut, plus la raison. */
export async function buildBanDm(
	context: AppContext,
	guild: Guild,
	reason: string,
): Promise<EmbedBuilder> {
	return buildSanctionDmEmbed({
		guild,
		title: 'Bannissement',
		description: await resolveTemplateText(context, guild.id, 'ban', FALLBACK_DESCRIPTION),
		fields: [{ name: 'Raison', value: reason }],
	})
}
