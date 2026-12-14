import type { AppContext } from '../../app/app_context.ts'
import { loadJoinBanEmotes } from '../join_ban/load_join_ban_emotes.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'

const LABEL = 'Réactions de bannissement (banEmotesAtJoin.json)'

export async function checkJoinBanEmotes(context: AppContext): Promise<DiagnosticLine> {
	try {
		const emotes = await loadJoinBanEmotes(context)
		return { status: 'ok', label: `${LABEL} : ${emotes.length} emoji(s)` }
	} catch (error) {
		return {
			status: 'error',
			label: LABEL,
			detail: error instanceof Error ? error.message : String(error),
		}
	}
}
