export type VoiceCleanupInput = {
	/** `null` quand le salon n'existe plus sur le serveur. */
	readonly voiceChannel: { readonly isVoice: boolean; readonly memberCount: number } | null
	readonly pairedTextChannelId: string | null
	readonly pairedTextExists: boolean
}

/**
 * - `keep` : rien à faire ;
 * - `clear_pairing` : le salon No-mic a disparu, on oublie l'association ;
 * - `forget` : le vocal a disparu, on supprime la ligne et le salon No-mic ;
 * - `delete` : le vocal est vide, on supprime aussi le vocal.
 */
export type VoiceCleanupDecision = 'keep' | 'clear_pairing' | 'forget' | 'delete'

/** Décide du sort d'un salon vocal temporaire connu en base au démarrage du bot. */
export function decideVoiceCleanup(input: Readonly<VoiceCleanupInput>): VoiceCleanupDecision {
	if (input.voiceChannel?.isVoice !== true) {
		return 'forget'
	}
	if (input.voiceChannel.memberCount === 0) {
		return 'delete'
	}
	if (input.pairedTextChannelId !== null && !input.pairedTextExists) {
		return 'clear_pairing'
	}
	return 'keep'
}
