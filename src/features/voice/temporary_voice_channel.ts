export type TemporaryVoiceChannel = {
	readonly channelId: string
	readonly ownerUserId: string | null
	/** Salon textuel « No-mic » associé, s'il existe. */
	readonly pairedTextChannelId: string | null
}
