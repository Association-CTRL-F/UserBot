/** Vrai pour une violation de clé unique MySQL/MariaDB (erreur 1062, `ER_DUP_ENTRY`). */
export function isDuplicateEntryError(error: unknown): boolean {
	if (typeof error !== 'object' || error === null) {
		return false
	}
	return (
		('errno' in error && error.errno === 1062) ||
		('code' in error && error.code === 'ER_DUP_ENTRY')
	)
}
