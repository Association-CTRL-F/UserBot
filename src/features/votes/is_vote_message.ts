export type VoteMessageCandidate = {
	readonly author: { readonly id: string }
	readonly embeds: readonly { readonly fields: readonly { readonly name: string }[] }[]
}

export const PROPOSITION_FIELD_NAME = 'Proposition'

/** Vrai si le message est un vote posté par le bot : auteur = bot et embed avec le champ « Proposition ». */
export function isVoteMessage(message: Readonly<VoteMessageCandidate>, botUserId: string): boolean {
	return (
		message.author.id === botUserId &&
		(message.embeds[0]?.fields.some((field) => field.name === PROPOSITION_FIELD_NAME) ?? false)
	)
}
