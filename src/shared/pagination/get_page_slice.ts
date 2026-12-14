export type PageSlice<T> = {
	readonly items: readonly T[]
	/** Numéro de page affiché (à partir de 1), ramené dans les bornes. */
	readonly page: number
	readonly totalPages: number
}

/** Découpe une liste en pages ; une liste vide donne une seule page vide. */
export function getPageSlice<T>(
	items: readonly T[],
	requestedPage: number,
	pageSize: number,
): PageSlice<T> {
	const totalPages = Math.max(1, Math.ceil(items.length / pageSize))
	const page = Math.min(Math.max(1, requestedPage), totalPages)
	return {
		items: items.slice((page - 1) * pageSize, page * pageSize),
		page,
		totalPages,
	}
}
