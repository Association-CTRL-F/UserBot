import { EmbedBuilder } from 'discord.js'
import { formatCodeBlockContent } from '../../shared/format_code_block_content.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import type { CustomCommand } from './custom_command.ts'

type DetailLabels = {
	/** Pseudo du créateur s'il est encore sur le serveur, sinon `null`. */
	readonly creatorTag: string | null
	readonly editorTag: string | null
}

/** Fiche d'une commande ; chaque champ tient dans les 1024 caractères permis par Discord. */
export function buildCommandDetailEmbed(
	command: Readonly<CustomCommand>,
	labels: Readonly<DetailLabels>,
): EmbedBuilder {
	const embed = new EmbedBuilder()
		.setColor(0xc27c0e)
		.setTitle(`Commande personnalisée "${command.name}"`)
		.addFields({
			name: 'Contenu',
			value: `\`\`\`${formatCodeBlockContent(command.content)}\`\`\``,
		})

	const aliases = command.triggers.filter((trigger) => trigger !== command.name)
	if (aliases.length > 0) {
		embed.addFields({
			name: 'Alias',
			value: `\`\`\`${formatCodeBlockContent(aliases.join(','))}\`\`\``,
		})
	}
	if (command.buttonUrl !== null) {
		embed.addFields({
			name: 'Lien externe',
			value: `\`\`\`${formatCodeBlockContent(command.buttonUrl)}\`\`\``,
		})
	}

	const created = formatDiscordTimestamp(command.createdAt)
	const history = [
		labels.creatorTag === null
			? `Créée le ${created}`
			: `Créée par ${labels.creatorTag} (${created})`,
	]
	if (command.updatedAt !== null) {
		const edited = formatDiscordTimestamp(command.updatedAt)
		history.push(
			labels.editorTag === null
				? `Dernière modification le ${edited}`
				: `Dernière modification par ${labels.editorTag} (${edited})`,
		)
	}
	history.push(`Utilisée ${command.useCount} fois`)

	return embed.addFields(
		{ name: 'Activation', value: command.isActive ? 'Activée' : 'Désactivée' },
		{ name: 'Historique', value: history.join('\n').slice(0, 1024) },
	)
}
