import { EmbedBuilder } from 'discord.js'
import type { User } from 'discord.js'
import { formatCodeBlockContent } from '../../shared/format_code_block_content.ts'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { formatElapsedTime } from '../../shared/format_elapsed_time.ts'

export type BanEventKind = 'ban' | 'unban'

const KIND_STYLES = {
	ban: { color: 0xc9572a, withExecutor: 'Membre banni par', withoutExecutor: 'Membre banni' },
	unban: {
		color: 0x57c92a,
		withExecutor: 'Membre débanni par',
		withoutExecutor: 'Membre débanni',
	},
} as const

type BanEventEmbedInput = {
	readonly kind: BanEventKind
	readonly user: User
	/** Auteur de l'action d'après le journal d'audit ; `null` si inconnu. */
	readonly executor: User | null
	/** Raison, affichée uniquement pour un ban. */
	readonly reason: string | null
}

/** Embed publié quand un ban ou un déban a été fait en dehors du bot (client Discord, autre outil). */
export function buildBanEventEmbed(input: Readonly<BanEventEmbedInput>): EmbedBuilder {
	const { kind, user, executor, reason } = input
	const style = KIND_STYLES[kind]
	const embed = new EmbedBuilder()
		.setColor(style.color)
		.setAuthor({ name: `${user.tag} (ID : ${user.id})`, iconURL: user.displayAvatarURL() })
		.addFields(
			{ name: 'Mention', value: user.toString(), inline: true },
			{
				name: 'Date de création du compte',
				value: formatDiscordTimestamp(user.createdAt),
				inline: true,
			},
			{ name: 'Âge du compte', value: formatElapsedTime(user.createdAt), inline: true },
		)
		.setTimestamp(new Date())

	if (executor) {
		embed.setFooter({
			iconURL: executor.displayAvatarURL(),
			text: `${style.withExecutor} ${executor.tag}`,
		})
	} else {
		embed.setFooter({ text: style.withoutExecutor })
	}
	if (kind === 'ban' && reason !== null && reason.trim() !== '') {
		embed.setDescription(`\`\`\`\n${formatCodeBlockContent(reason, 4000)}\n\`\`\``)
	}
	return embed
}
