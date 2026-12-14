export type PageDirection = 'previous' | 'next'

/** Page après un clic sur ◀ ou ▶, sans rebouclage : on reste sur la première ou la dernière page. */
export function resolvePageChange(
	currentPage: number,
	direction: PageDirection,
	totalPages: number,
): number {
	const target = direction === 'previous' ? currentPage - 1 : currentPage + 1
	return Math.min(Math.max(1, target), totalPages)
}
