import type { Guild, GuildMember, PermissionsString } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { TemporaryVoiceChannelRepository } from '../voice/temporary_voice_channel_repository.ts'
import type { ChannelAccessEntry } from './describe_channel_list_access.ts'
import { describeChannelListAccess } from './describe_channel_list_access.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'
import { readChannelAccess } from './read_channel_access.ts'

const LABEL = 'Vocaux temporaires et salons No-mic suivis'

/** Le bot supprime le vocal quand il se vide. */
const VOICE_REQUIREMENTS: readonly PermissionsString[] = ['ViewChannel', 'ManageChannels']

/**
 * Le salon No-mic retire la vue à `@everyone` : sans Administrateur ni dérogation, le bot ne le
 * voit plus. Il doit pourtant y gérer les permissions des membres et le supprimer.
 */
const NO_MIC_REQUIREMENTS: readonly PermissionsString[] = [
	'ViewChannel',
	'ManageChannels',
	'ManageRoles',
]

/** Vérifie que le bot voit et peut gérer les vocaux temporaires et salons No-mic en cours. */
export async function checkTemporaryVoiceAccess(
	context: AppContext,
	guild: Guild,
	me: GuildMember,
): Promise<DiagnosticLine> {
	try {
		const records = await new TemporaryVoiceChannelRepository(context.db.userbot).listByGuild(
			guild.id,
		)
		const checks = records.flatMap((record) => [
			{ channelId: record.channelId, required: VOICE_REQUIREMENTS },
			...(record.pairedTextChannelId === null
				? []
				: [{ channelId: record.pairedTextChannelId, required: NO_MIC_REQUIREMENTS }]),
		])
		if (checks.length === 0) {
			return { status: 'ok', label: `${LABEL} : aucun en cours` }
		}
		const entries: ChannelAccessEntry[] = await Promise.all(
			checks.map(async ({ channelId, required }) => ({
				channelId,
				access: await readChannelAccess(guild, me, channelId, required),
			})),
		)
		return describeChannelListAccess(LABEL, entries, 'warning')
	} catch (error) {
		return {
			status: 'error',
			label: LABEL,
			detail: error instanceof Error ? error.message : String(error),
		}
	}
}
