import { EmbedBuilder } from 'discord.js'
import type { Guild } from 'discord.js'
import type { TemplateRepository } from '../templates/template_repository.ts'

/** Texte historique, utilisé si le modèle `ban_scam` est absent de la base. */
const FALLBACK_DESCRIPTION = `**Vous êtes à présent banni du serveur**
Votre compte semble avoir été compromis. Pour votre sécurité, nous vous conseillons de changer vos mots de passe.
Si vous estimez que cette sanction est illégitime, vous pouvez effectuer une demande de levée de bannissement que nous étudierons à l'adresse https://moderation.ctrl-f.info`

/** Message privé envoyé à un compte banni pour spam (compte probablement compromis). */
export async function buildScamBanDm(
	guild: Guild,
	templates: TemplateRepository,
): Promise<EmbedBuilder> {
	const template = await templates.get(guild.id, 'ban_scam').catch(() => null)
	return new EmbedBuilder()
		.setColor('#C27C0E')
		.setTitle('Scam')
		.setDescription(template?.content ?? FALLBACK_DESCRIPTION)
		.setAuthor({
			name: guild.name,
			iconURL: guild.iconURL() ?? undefined,
		})
}
