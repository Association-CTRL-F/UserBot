import { mkdir, rename, rm, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { Logger } from '../logger/logger.ts'

export type ConfigFileSystem = {
	readonly mkdir: (path: string) => Promise<unknown>
	readonly writeFile: (path: string, content: string) => Promise<void>
	readonly rename: (from: string, to: string) => Promise<void>
	readonly remove: (path: string) => Promise<void>
}

const nodeFileSystem: ConfigFileSystem = {
	mkdir: (path) => mkdir(path, { recursive: true }),
	writeFile: (path, content) => writeFile(path, content, { encoding: 'utf8', mode: 0o600 }),
	rename,
	remove: (path) => rm(path, { force: true }),
}

// Codes renvoyés quand le fichier est monté seul dans le conteneur (bind mount d'un fichier) :
// pas de droit d'écriture dans le dossier de l'image, ou renommage impossible sur un point de montage.
const MOUNTED_FILE_CODES = new Set(['EACCES', 'EPERM', 'EBUSY', 'EXDEV'])

function isMountedFileError(error: unknown): boolean {
	return (
		error instanceof Error &&
		'code' in error &&
		typeof error.code === 'string' &&
		MOUNTED_FILE_CODES.has(error.code)
	)
}

/**
 * Écrit le fichier de configuration atomiquement (fichier temporaire puis renommage). Si le
 * fichier est monté seul et que le renommage est impossible, l'écrit directement à sa place :
 * le contenu a déjà été validé, seule l'atomicité est perdue.
 */
export async function writeConfigFile(
	path: string,
	content: string,
	logger: Logger,
	fileSystem: ConfigFileSystem = nodeFileSystem,
): Promise<void> {
	await fileSystem.mkdir(dirname(path))
	const temporaryPath = `${path}.${process.pid}.tmp`
	try {
		await fileSystem.writeFile(temporaryPath, content)
		await fileSystem.rename(temporaryPath, path)
		return
	} catch (error) {
		await fileSystem.remove(temporaryPath).catch(() => undefined)
		if (!isMountedFileError(error)) {
			throw error
		}
		logger.warn(
			{ path, error },
			'Écriture atomique de la configuration impossible (fichier monté seul ?) : écriture directe',
		)
	}
	await fileSystem.writeFile(path, content)
}
