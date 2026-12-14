import { EmbedBuilder } from 'discord.js'
import type { User } from 'discord.js'
import { formatCodeBlockContent } from '../../../shared/format_code_block_content.ts'
import { formatDiscordTimestamp } from '../../../shared/format_discord_timestamp.ts'
import { formatElapsedTime } from '../../../shared/format_elapsed_time.ts'

type BanLogEmbedInput = {
	readonly moderator: User
	/** `null` quand le compte est introuvable : seul l'identifiant est affiché. */
	readonly targetUser: User | null
	readonly targetUserId: string
	readonly logReason: string
	/** Nom du fichier image joint au message, affiché dans l'embed ; `null` sans preuve image. */
	readonly proofImageName?: string | null
}

/** Embed publié dans le salon des logs de bannissement. */
export function buildBanLogEmbed(input: Readonly<BanLogEmbedInput>): EmbedBuilder {
	const { moderator, targetUser, targetUserId, logReason } = input
	const embed = new EmbedBuilder()
		.setColor('#C9572A')
		.setAuthor({
			name: `${targetUser?.tag ?? targetUserId} (ID : ${targetUserId})`,
			iconURL: targetUser?.displayAvatarURL(),
		})
		.setDescription(
			`\`\`\`\n${moderator.tag} : ${formatCodeBlockContent(logReason, 3800)}\n\`\`\``,
		)
		.setFooter({
			iconURL: moderator.displayAvatarURL(),
			text: `Membre banni par ${moderator.tag}`,
		})
		.setTimestamp(new Date())

	if (targetUser) {
		embed.addFields(
			{ name: 'Mention', value: targetUser.toString(), inline: true },
			{
				name: 'Date de création du compte',
				value: formatDiscordTimestamp(targetUser.createdAt),
				inline: true,
			},
			{ name: 'Âge du compte', value: formatElapsedTime(targetUser.createdAt), inline: true },
		)
	} else {
		embed.addFields({
			name: 'Utilisateur',
			value: `<@${targetUserId}> (ID : ${targetUserId})`,
			inline: true,
		})
	}

	if (input.proofImageName) {
		embed.setImage(`attachment://${input.proofImageName}`)
	}

	return embed
}
