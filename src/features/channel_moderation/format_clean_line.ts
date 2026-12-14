import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'

export type CleanLineInput = {
	readonly createdAt: Date | number
	readonly authorId: string
	readonly content: string
	readonly attachmentNames: readonly string[]
	readonly embedCount: number
}

function describeContent(input: Readonly<CleanLineInput>): string {
	const files =
		input.attachmentNames.length === 0
			? ''
			: `[${input.attachmentNames.length > 1 ? 'Fichiers' : 'Fichier'} : ${input.attachmentNames.join(', ')}]`
	const text = input.content.trim()
	if (text !== '' && files !== '') {
		return `${text} ${files}`
	}
	if (text !== '' || files !== '') {
		return text === '' ? files : text
	}
	return input.embedCount > 0 ? '[Embed]' : '[Aucun contenu texte]'
}

/** Ligne de transcription d'un message supprimé : horodatage, auteur, texte ou fichiers. */
export function formatCleanLine(input: Readonly<CleanLineInput>): string {
	return `${formatDiscordTimestamp(input.createdAt)} <@${input.authorId}>: ${describeContent(input)}`
}
