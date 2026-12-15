import { isDeepStrictEqual } from 'node:util'
import type { Logger } from '../logger/logger.ts'
import { applyConfigOverrides } from './apply_config_overrides.ts'
import type { ConfigOverride, ConfigOverrideSource } from './config_override.ts'
import { diffConfigOverrides } from './diff_config_overrides.ts'
import type { GuildConfig } from './guild_config_schema.ts'
import { InvalidConfigError } from './invalid_config_error.ts'
import { OVERRIDABLE_CONFIG_KEYS } from './overridable_config_keys.ts'
import { parseGuildConfig } from './parse_guild_config.ts'
import { readConfigFile } from './read_config_file.ts'
import { readConfigValue } from './read_config_value.ts'

/** Surcharge en base, avec la valeur qu'elle remplace dans config.json. */
export type ConfigOverrideView = ConfigOverride & { readonly fileValue: unknown }

type LoadOptions = {
	readonly path: string
	readonly source: ConfigOverrideSource
	readonly logger: Logger
}

function valuesOf(overrides: ReadonlyMap<string, ConfigOverride>): Map<string, unknown> {
	return new Map([...overrides].map(([key, override]) => [key, override.value]))
}

/**
 * Configuration du serveur : config.json (géré par l'infra, en lecture seule) est la base, les
 * valeurs modifiées par /setup sont stockées en base et passent devant. Seules les clés qui
 * diffèrent du fichier sont gardées en base.
 */
export class ConfigStore {
	readonly #file: GuildConfig
	readonly #source: ConfigOverrideSource
	readonly #logger: Logger
	#overrides: ReadonlyMap<string, ConfigOverride>
	#current: GuildConfig
	#queue: Promise<unknown> = Promise.resolve()

	private constructor(
		file: GuildConfig,
		overrides: ReadonlyMap<string, ConfigOverride>,
		current: GuildConfig,
		options: Readonly<LoadOptions>,
	) {
		this.#file = file
		this.#overrides = overrides
		this.#current = current
		this.#source = options.source
		this.#logger = options.logger
	}

	static async load(options: Readonly<LoadOptions>): Promise<ConfigStore> {
		const { path, source, logger } = options
		const file = await readConfigFile(path)
		const known = new Set(OVERRIDABLE_CONFIG_KEYS)
		const rows = await source.list(file.guild.GUILD_ID)
		const ignored = rows.filter((row) => !known.has(row.key)).map((row) => row.key)
		if (ignored.length > 0) {
			logger.warn(
				{ keys: ignored },
				'Valeurs de configuration en base ignorées : clés inconnues de cette version',
			)
		}
		const overrides = new Map(
			rows.filter((row) => known.has(row.key)).map((row) => [row.key, row]),
		)
		let current: GuildConfig
		try {
			current = parseGuildConfig(applyConfigOverrides(file, valuesOf(overrides)))
		} catch (error) {
			const keys = [...overrides.keys()].join(', ')
			throw new InvalidConfigError(
				`Les valeurs en base (table guild_config_overrides : ${keys}) rendent la configuration invalide`,
				{ cause: error },
			)
		}
		if (overrides.size > 0) {
			logger.info(
				{ path, keys: [...overrides.keys()] },
				`Utilisation de la configuration en base pour ${overrides.size} clé(s), prioritaire sur config.json`,
			)
		} else {
			logger.info({ path }, 'Configuration du serveur chargée depuis config.json')
		}
		return new ConfigStore(file, overrides, current, options)
	}

	get current(): GuildConfig {
		return this.#current
	}

	/** Valeurs en base, triées par clé. */
	get overrides(): readonly ConfigOverrideView[] {
		return [...this.#overrides.values()]
			.map((override) => ({
				...override,
				fileValue: readConfigValue(this.#file, override.key),
			}))
			.sort((left, right) => left.key.localeCompare(right.key))
	}

	/**
	 * Valide le candidat AVANT toute écriture, enregistre en base les clés qui diffèrent du
	 * fichier, puis seulement remplace la valeur en mémoire. Les mises à jour sont exécutées
	 * l'une après l'autre.
	 */
	update(
		change: (current: GuildConfig) => unknown,
		actorId: string | null,
	): Promise<GuildConfig> {
		return this.#enqueue(() => parseGuildConfig(change(this.#current)), actorId)
	}

	/** Supprime les valeurs en base de `keys` : ces clés reprennent la valeur de config.json. */
	reset(keys: readonly string[], actorId: string | null): Promise<GuildConfig> {
		return this.#enqueue(() => {
			const remaining = new Map(this.#overrides)
			for (const key of keys) {
				remaining.delete(key)
			}
			return parseGuildConfig(applyConfigOverrides(this.#file, valuesOf(remaining)))
		}, actorId)
	}

	#enqueue(computeNext: () => GuildConfig, actorId: string | null): Promise<GuildConfig> {
		const run = this.#queue.then(async () => {
			const next = computeNext()
			await this.#persist(next, actorId)
			this.#current = next
			return next
		})
		this.#queue = run.catch(() => undefined)
		return run
	}

	async #persist(next: GuildConfig, actorId: string | null): Promise<void> {
		const desired = diffConfigOverrides(this.#file, next)
		const rebuilt = parseGuildConfig(applyConfigOverrides(this.#file, desired))
		if (!isDeepStrictEqual(rebuilt, next)) {
			throw new Error('Modification de configuration hors des clés modifiables à chaud')
		}
		const upserts = new Map(
			[...desired].filter(
				([key, value]) => !isDeepStrictEqual(this.#overrides.get(key)?.value, value),
			),
		)
		const deletes = [...this.#overrides.keys()].filter((key) => !desired.has(key))
		if (upserts.size === 0 && deletes.length === 0) {
			return
		}
		const at = new Date()
		await this.#source.save(this.#file.guild.GUILD_ID, { upserts, deletes }, actorId, at)
		const overrides = new Map(this.#overrides)
		for (const key of deletes) {
			overrides.delete(key)
		}
		for (const [key, value] of upserts) {
			overrides.set(key, { key, value, updatedBy: actorId, updatedAt: at })
		}
		this.#overrides = overrides
		this.#logger.info(
			{ actorId, changed: [...upserts.keys()], removed: deletes },
			'Configuration modifiée en base',
		)
	}
}
