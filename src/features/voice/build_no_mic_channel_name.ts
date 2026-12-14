const PREFIX = 'No-mic '
const CHANNEL_NAME_MAX_LENGTH = 100

/** Nom du salon textuel No-mic d'un vocal (limité à 100 caractères, maximum Discord). */
export function buildNoMicChannelName(voiceChannelName: string): string {
	return `${PREFIX}${voiceChannelName}`.slice(0, CHANNEL_NAME_MAX_LENGTH)
}
