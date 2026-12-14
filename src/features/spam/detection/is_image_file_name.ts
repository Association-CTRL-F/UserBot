export function isImageFileName(fileName: string): boolean {
	return /\.(png|jpe?g|gif|webp)$/i.test(fileName)
}
