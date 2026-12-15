import { isDeepStrictEqual } from 'node:util'
import type { Logger } from '../logger/logger.ts'
import { diffConfigKeys } from './diff_config_keys.ts'
import type { GuildConfig } from './guild_config_schema.ts'
import { InvalidConfigError } from './invalid_config_error.ts'
import { parseGuildConfig } from './parse_guild_config.ts'
import { readConfigFile } from './read_config_file.ts'
import type { StoredConfigSource } from './stored_config.ts'

/** D'où vient la configuration en vigueur. */
export type ConfigOrigin =
	| { readonly kind: 'file' }
	| {
			readonly kind: 'database'
			readonly updatedBy: string | null
			readonly updatedAt: Date
			/** Clés dont la valeur de config.json n'est pas appliquée. */
			readonly differsFromFile: readonly string[]
	  }

type LoadOptions = {
	readonly path: string
	readonly source: StoredConfigSource
	readonly logger: Logger
}

type StoredMeta = { readonly updatedBy: string | null; readonly updatedAt: Date }

/**
 * Configuration du serveur. config.json (déployé par l'infra, jamais écrit par le bot) sert tant
 * qu'il n'y a pas de configuration en base ; dès que /setup en enregistre une, c'est elle qui
 * est utilisée, en entier, jusqu'à `/setup reset`.
 */
export class ConfigStore {
	readonly #file: GuildConfig
	readonly #source: StoredConfigSource
	readonly #logger: Logger
	#stored: StoredMeta | null
	#current: GuildConfig
	#queue: Promise<unknown> = Promise.resolve()

	private constructor(
		file: GuildConfig,
		current: GuildConfig,
		stored: StoredMeta | null,
		options: Readonly<LoadOptions>,
	) {
		this.#file = file
		this.#current = current
		this.#stored = stored
		this.#source = options.source
		this.#logger = options.logger
	}

	static async load(options: Readonly<LoadOptions>): Promise<ConfigStore> {
		const { path, source, logger } = options
		const file = await readConfigFile(path)
		const guildId = file.guild.GUILD_ID
		const stored = await source.find(guildId)
		if (stored === null) {
			logger.info(
				{ path },
				'Configuration chargée depuis config.json (aucune configuration en base)',
			)
			return new ConfigStore(file, file, null, options)
		}
		let config: GuildConfig
		try {
			config = parseGuildConfig(stored.config)
		} catch (error) {
			throw new InvalidConfigError(
				`La configuration en base (table guild_config, serveur ${guildId}) est invalide : corrigez-la, ou supprimez la ligne pour revenir à config.json`,
				{ cause: error },
			)
		}
		if (config.guild.GUILD_ID !== guildId) {
			throw new InvalidConfigError(
				`La configuration en base du serveur ${guildId} porte GUILD_ID ${config.guild.GUILD_ID} : corrigez la table guild_config`,
			)
		}
		const meta = { updatedBy: stored.updatedBy, updatedAt: stored.updatedAt }
		logger.info(
			{ ...meta, path, differsFromFile: diffConfigKeys(file, config) },
			'Utilisation de la configuration en base (enregistrée par /setup) : config.json est ignoré',
		)
		return new ConfigStore(file, config, meta, options)
	}

	get current(): GuildConfig {
		return this.#current
	}

	get origin(): ConfigOrigin {
		if (this.#stored === null) {
			return { kind: 'file' }
		}
		return {
			kind: 'database',
			...this.#stored,
			differsFromFile: diffConfigKeys(this.#file, this.#current),
		}
	}

	/**
	 * Valide le candidat AVANT toute écriture, l'enregistre en entier en base (la configuration
	 * en base est créée au premier changement), puis seulement remplace la valeur en mémoire.
	 * Les mises à jour sont exécutées l'une après l'autre.
	 */
	update(
		change: (current: GuildConfig) => unknown,
		actorId: string | null,
	): Promise<GuildConfig> {
		return this.#enqueue(async () => {
			const next = parseGuildConfig(change(this.#current))
			if (next.guild.GUILD_ID !== this.#file.guild.GUILD_ID) {
				throw new Error('GUILD_ID ne se modifie que dans config.json')
			}
			if (isDeepStrictEqual(next, this.#current)) {
				return next
			}
			const at = new Date()
			await this.#source.save(this.#file.guild.GUILD_ID, next, actorId, at)
			this.#logger.info(
				{ actorId, changed: diffConfigKeys(this.#current, next) },
				'Configuration enregistrée en base',
			)
			this.#stored = { updatedBy: actorId, updatedAt: at }
			return next
		})
	}

	/** Supprime la configuration en base : config.json redevient la configuration en vigueur. */
	reset(actorId: string | null): Promise<GuildConfig> {
		return this.#enqueue(async () => {
			await this.#source.remove(this.#file.guild.GUILD_ID)
			this.#logger.info({ actorId }, 'Configuration en base supprimée : retour à config.json')
			this.#stored = null
			return this.#file
		})
	}

	#enqueue(compute: () => Promise<GuildConfig>): Promise<GuildConfig> {
		const run = this.#queue.then(async () => {
			const next = await compute()
			this.#current = next
			return next
		})
		this.#queue = run.catch(() => undefined)
		return run
	}
}
