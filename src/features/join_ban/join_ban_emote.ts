/** Réaction proposée aux modérateurs sur le log d'arrivée, avec la raison du ban associée. */
export type JoinBanEmote = {
	/** Emoji Unicode ou identifiant d'emoji personnalisé. */
	readonly key: string
	readonly reason: string
}
