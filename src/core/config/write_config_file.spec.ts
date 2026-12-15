import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { createLogger } from '../logger/logger.ts'
import { writeConfigFile } from './write_config_file.ts'
import type { ConfigFileSystem } from './write_config_file.ts'

const logger = createLogger({ level: 'fatal', pretty: false })
const PATH = '/app/config/env/config.json'

function errorWithCode(code: string): Error {
	return Object.assign(new Error(code), { code })
}

type FakeOptions = {
	readonly failTemporaryWrite?: string
	readonly failRename?: string
}

function createFakeFileSystem(options: FakeOptions = {}) {
	const files = new Map<string, string>()
	const removed: string[] = []
	const fileSystem: ConfigFileSystem = {
		mkdir: () => Promise.resolve(),
		writeFile: (path, content) => {
			if (path !== PATH && options.failTemporaryWrite !== undefined) {
				return Promise.reject(errorWithCode(options.failTemporaryWrite))
			}
			files.set(path, content)
			return Promise.resolve()
		},
		rename: (from, to) => {
			if (options.failRename !== undefined) {
				return Promise.reject(errorWithCode(options.failRename))
			}
			const content = files.get(from)
			assert.ok(content !== undefined)
			files.delete(from)
			files.set(to, content)
			return Promise.resolve()
		},
		remove: (path) => {
			removed.push(path)
			files.delete(path)
			return Promise.resolve()
		},
	}
	return { fileSystem, files, removed }
}

describe('writeConfigFile', () => {
	test('écrit par un fichier temporaire puis le renomme', async () => {
		const { fileSystem, files } = createFakeFileSystem()
		await writeConfigFile(PATH, '{"a":1}\n', logger, fileSystem)
		assert.deepEqual([...files], [[PATH, '{"a":1}\n']])
	})

	test('écrit directement si le renommage échoue sur un fichier monté seul', async () => {
		const { fileSystem, files, removed } = createFakeFileSystem({ failRename: 'EBUSY' })
		await writeConfigFile(PATH, '{"a":2}\n', logger, fileSystem)
		assert.deepEqual([...files], [[PATH, '{"a":2}\n']])
		assert.equal(removed.length, 1)
	})

	test('écrit directement si le dossier refuse le fichier temporaire', async () => {
		const { fileSystem, files } = createFakeFileSystem({ failTemporaryWrite: 'EACCES' })
		await writeConfigFile(PATH, '{"a":3}\n', logger, fileSystem)
		assert.deepEqual([...files], [[PATH, '{"a":3}\n']])
	})

	test('propage les autres erreurs sans toucher au fichier', async () => {
		const { fileSystem, files } = createFakeFileSystem({ failRename: 'ENOSPC' })
		await assert.rejects(writeConfigFile(PATH, '{"a":4}\n', logger, fileSystem), {
			code: 'ENOSPC',
		})
		assert.equal(files.has(PATH), false)
		assert.equal(files.size, 0)
	})
})
