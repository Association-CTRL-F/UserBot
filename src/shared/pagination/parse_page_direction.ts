import type { PageDirection } from './resolve_page_change.ts'

/** Lit la direction encodée à la fin d'un customId de pagination (`pagination:<jeton>:next`). */
export function parsePageDirection(customId: string, token: string): PageDirection | null {
	if (customId === `pagination:${token}:previous`) {
		return 'previous'
	}
	if (customId === `pagination:${token}:next`) {
		return 'next'
	}
	return null
}
