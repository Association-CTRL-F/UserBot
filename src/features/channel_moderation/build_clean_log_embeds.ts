import { EmbedBuilder } from 'discord.js'
import { splitTranscriptLines } from './split_transcript_lines.ts'

const CLEAN_COLOR = 0x0000ff
const EMBED_DESCRIPTION_MAX = 4096

export type CleanLogContext = {
	readonly executorTag: string
	readonly executorAvatarUrl: string
	readonly channelName: string
}

/**
 * Embeds de log d'un /clean : un par bloc de 4096 caractères, envoyés chacun dans son message
 * (deux blocs pleins dépasseraient les 6000 caractères autorisés par message).
 */
export function buildCleanLogEmbeds(
	lines: readonly string[],
	info: Readonly<CleanLogContext>,
): EmbedBuilder[] {
	const chunks = splitTranscriptLines(lines, EMBED_DESCRIPTION_MAX)
	return chunks.map((chunk, index) => {
		const embed = new EmbedBuilder().setColor(CLEAN_COLOR).setDescription(chunk)
		if (index === 0) {
			embed.setTitle('Clean')
		}
		if (index === chunks.length - 1) {
			embed
				.setFooter({
					iconURL: info.executorAvatarUrl,
					text: `Exécuté par ${info.executorTag} dans #${info.channelName}`,
				})
				.setTimestamp(new Date())
		}
		return embed
	})
}
