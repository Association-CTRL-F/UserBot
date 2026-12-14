export class InvalidJoinBanEmotesError extends Error {
	readonly code = 'INVALID_JOIN_BAN_EMOTES'

	constructor(message: string, options?: ErrorOptions) {
		super(message, options)
		this.name = 'InvalidJoinBanEmotesError'
	}
}
