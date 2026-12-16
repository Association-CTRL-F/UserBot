/** Taille lisible en Mo ou Ko, à la française (`10,5 Mo`). */
export function formatFileSize(bytes: number): string {
	const megabytes = bytes / (1024 * 1024)
	if (megabytes >= 1) {
		return `${megabytes.toFixed(1).replace('.', ',')} Mo`
	}
	return `${Math.max(1, Math.round(bytes / 1024))} Ko`
}
