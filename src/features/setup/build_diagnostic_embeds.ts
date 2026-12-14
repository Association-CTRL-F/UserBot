import { EmbedBuilder } from 'discord.js'
import { splitMessageText } from '../templates/split_message_text.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'
import { formatDiagnosticLine } from './format_diagnostic_line.ts'
import { pickDiagnosticColor } from './pick_diagnostic_color.ts'

/** Un embed tient 4096 caractères, et tous les embeds d'un message 6000 au total. */
const CHUNK_LENGTH = 3800
const TOTAL_LENGTH = 5500

/** Répartit le diagnostic sur plusieurs embeds si besoin, en respectant les limites de Discord. */
export function buildDiagnosticEmbeds(
	lines: readonly DiagnosticLine[],
	version: string,
): readonly EmbedBuilder[] {
	const text = lines.map(formatDiagnosticLine).join('\n')
	const truncated = text.length > TOTAL_LENGTH ? `${text.slice(0, TOTAL_LENGTH)}…` : text
	const color = pickDiagnosticColor(lines)
	return splitMessageText(truncated, CHUNK_LENGTH).map((chunk, index, chunks) => {
		const embed = new EmbedBuilder()
			.setColor(color)
			.setTitle(index === 0 ? 'Diagnostic UserBot' : `Diagnostic UserBot (suite ${index})`)
			.setDescription(chunk)
		return index === chunks.length - 1
			? embed.setFooter({ text: `Version ${version}` }).setTimestamp()
			: embed
	})
}
