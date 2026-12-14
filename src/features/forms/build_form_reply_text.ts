const SCAM_WARNING =
	"⚠️ Si quelqu'un te MP suite à ta demande, **c'est une arnaque**, ne répond pas et contacte immédiatement un modérateur ⚠️"

type ReplyOptions = {
	readonly isSelf: boolean
	readonly memberMention: string
	readonly channelMention: string | null
}

/** Réponse publique après l'envoi du formulaire, avec l'avertissement anti-arnaque. */
export function buildFormReplyText(options: Readonly<ReplyOptions>): string {
	if (options.isSelf) {
		return `Formulaire envoyé en message privé 👌\n\n${SCAM_WARNING}`
	}
	const destination =
		options.channelMention === null
			? 'remplis le formulaire reçu en message privé 👌'
			: `remplis le formulaire reçu en message privé puis poste le dans ${options.channelMention} 👌`
	return `${options.memberMention}, ${destination}\n\n${SCAM_WARNING}`
}
