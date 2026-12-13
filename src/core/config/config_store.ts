import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import type { Logger } from '../logger/logger.ts'
import { guildConfigSchema } from './guild_config_schema.ts'
import type { GuildConfig } from './guild_config_schema.ts'
import { InvalidConfigError } from './invalid_config_error.ts'

function parseCandidate(candidate: unknown): GuildConfig {
	const result = guildConfigSchema.safeParse(candidate)
	if (result.success) {
		return result.data
	}
	const issues = result.error.issues.map(
		(issue) => `- ${issue.path.join('.') || 'racine'} : ${issue.message}`,
	)
	throw new InvalidConfigError(`Configuration invalide :\n${issues.join('\n')}`)
}

export class ConfigStore {
	readonly #path: string
	#current: GuildConfig
	#queue: Promise<unknown> = Promise.resolve()

	private constructor(path: string, current: GuildConfig) {
		this.#path = path
		this.#current = current
	}

	static async load(path: string, logger: Logger): Promise<ConfigStore> {
		let raw: string
		try {
			raw = await readFile(path, 'utf8')
		} catch (error) {
			throw new InvalidConfigError(
				`Impossible de lire le fichier de configuration (${path})`,
				{
					cause: error,
				},
			)
		}
		let parsed: unknown
		try {
			parsed = JSON.parse(raw)
		} catch (error) {
			throw new InvalidConfigError(
				`Le fichier de configuration (${path}) n'est pas du JSON valide`,
				{
					cause: error,
				},
			)
		}
		const config = parseCandidate(parsed)
		logger.info({ path }, 'Configuration du serveur chargée')
		return new ConfigStore(path, config)
	}

	get current(): GuildConfig {
		return this.#current
	}

	/**
	 * Valide le candidat AVANT toute écriture, écrit atomiquement, puis seulement remplace
	 * la valeur en mémoire. Les mises à jour concurrentes sont exécutées l'une après l'autre.
	 */
	update(change: (current: GuildConfig) => unknown): Promise<GuildConfig> {
		const run = this.#queue.then(async () => {
			const next = parseCandidate(change(this.#current))
			await this.#write(next)
			this.#current = next
			return next
		})
		this.#queue = run.catch(() => undefined)
		return run
	}

	async #write(config: GuildConfig): Promise<void> {
		await mkdir(dirname(this.#path), { recursive: true })
		const temporaryPath = `${this.#path}.${process.pid}.tmp`
		await writeFile(temporaryPath, `${JSON.stringify(config, null, '\t')}\n`, {
			encoding: 'utf8',
			mode: 0o600,
		})
		await rename(temporaryPath, this.#path)
	}
}
