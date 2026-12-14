import type { AppContext } from '../../app/app_context.ts'
import { countStuckItems } from './count_stuck_items.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'
import { describeStuckCounts } from './describe_stuck_counts.ts'

export async function checkStuckItems(context: AppContext): Promise<readonly DiagnosticLine[]> {
	try {
		return describeStuckCounts(await countStuckItems(context.db.userbot))
	} catch (error) {
		return [
			{
				status: 'error',
				label: 'Éléments planifiés en échec',
				detail: error instanceof Error ? error.message : String(error),
			},
		]
	}
}
