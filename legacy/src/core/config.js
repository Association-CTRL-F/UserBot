import { readFile, writeFile, rename } from 'node:fs/promises'
import { dirname } from 'node:path'
import { mkdir } from 'node:fs/promises'

const DISCORD_ID = /^\d{17,20}$/
const CONFIG_PATH = process.env.CONFIG_PATH || './config/env/config.json'

const requiredEnvironment = [
	'DISCORD_TOKEN',
	'DB_HOST',
	'DB_USER',
	'DB_PASS',
	'DB_NAME_USERBOT',
	'DB_NAME_MODERATION',
	'DB_NAME_URLS_API',
]

const optionalId = (value, path, errors) => {
	if (value === null || value === undefined || value === '') return null
	if (!DISCORD_ID.test(String(value)))
		errors.push(`${path} doit être un identifiant Discord valide`)
	return String(value)
}

const idList = (value, path, errors) => {
	if (value === null || value === undefined || value === '') return ''
	const values = Array.isArray(value) ? value : String(value).split(',')
	const normalized = values.map((item) => String(item).trim()).filter(Boolean)
	for (const id of normalized) optionalId(id, path, errors)
	return [...new Set(normalized)].join(',')
}

const defaultConfig = {
	timezone: 'Europe/Paris',
	richPresenceText: '',
	guild: {
		GUILD_ID: '',
		TIMEOUT_JOIN: '30m',
		COMMANDS_PREFIX: '!',
		channels: {
			LEAVE_JOIN_CHANNEL_ID: null,
			REPORT_CHANNEL_ID: null,
			LOGS_MESSAGES_CHANNEL_ID: null,
			LOGS_BANS_CHANNEL_ID: null,
			LOGS_ROLES_CHANNEL_ID: null,
			MEDIATION_CHANNEL_ID: null,
			CONFIG_CHANNEL_ID: null,
			UPGRADE_CHANNEL_ID: null,
			BLABLA_CHANNEL_ID: null,
			BP_CHANNEL_ID: null,
		},
		roles: {
			MEMBER_ROLE_ID: null,
			JOIN_ROLE_ID: null,
			MUTED_ROLE_ID: null,
			STAFF_EDITEURS_ROLE_ID: null,
			MODO_ROLE_ID: null,
			CERTIF_ROLE_ID: null,
		},
		managers: {
			VOICE_MANAGER_CHANNELS_IDS: '',
			NOLOGS_MANAGER_CHANNELS_IDS: '',
			NOTEXT_MANAGER_CHANNELS_IDS: '',
			THREADS_MANAGER_CHANNELS_IDS: '',
		},
	},
}

const merge = (base, input) => {
	if (!input || typeof input !== 'object' || Array.isArray(input)) return structuredClone(base)
	const output = structuredClone(base)
	for (const [key, value] of Object.entries(input)) {
		if (
			value &&
			typeof value === 'object' &&
			!Array.isArray(value) &&
			typeof output[key] === 'object' &&
			output[key] !== null
		)
			output[key] = merge(output[key], value)
		else output[key] = value
	}
	return output
}

export const validateEnvironment = () => {
	const missing = requiredEnvironment.filter((name) => {
		// Un mot de passe MariaDB vide est valide, notamment avec certaines
		// installations locales XAMPP. La variable doit toutefois exister.
		if (name === 'DB_PASS') return process.env[name] === undefined

		return !process.env[name]?.trim()
	})

	if (missing.length)
		throw new Error(`Variables d'environnement manquantes : ${missing.join(', ')}`)
}

export const validateConfig = (input) => {
	const config = merge(defaultConfig, input)
	const errors = []

	if (!config.timezone || typeof config.timezone !== 'string')
		errors.push('timezone est obligatoire')
	if (!DISCORD_ID.test(String(config.guild.GUILD_ID || '')))
		errors.push('guild.GUILD_ID est invalide')
	if (!config.guild.COMMANDS_PREFIX || String(config.guild.COMMANDS_PREFIX).length > 5) {
		errors.push('guild.COMMANDS_PREFIX doit contenir entre 1 et 5 caractères')
	}

	for (const key of Object.keys(defaultConfig.guild.channels)) {
		config.guild.channels[key] = optionalId(
			config.guild.channels[key],
			`guild.channels.${key}`,
			errors,
		)
	}
	for (const key of Object.keys(defaultConfig.guild.roles)) {
		config.guild.roles[key] = optionalId(config.guild.roles[key], `guild.roles.${key}`, errors)
	}
	for (const key of Object.keys(defaultConfig.guild.managers)) {
		config.guild.managers[key] = idList(
			config.guild.managers[key],
			`guild.managers.${key}`,
			errors,
		)
	}

	if (errors.length) throw new Error(`Configuration invalide :\n- ${errors.join('\n- ')}`)
	return config
}

export const loadConfig = async () => {
	validateEnvironment()
	const raw = await readFile(CONFIG_PATH, 'utf8')
	return validateConfig(JSON.parse(raw))
}

export const saveConfig = async (config) => {
	const validated = validateConfig(config)
	await mkdir(dirname(CONFIG_PATH), { recursive: true })
	const temporaryPath = `${CONFIG_PATH}.${process.pid}.tmp`
	await writeFile(temporaryPath, `${JSON.stringify(validated, null, 2)}\n`, {
		encoding: 'utf8',
		mode: 0o600,
	})
	await rename(temporaryPath, CONFIG_PATH)
	return validated
}

export const patchConfig = async (currentConfig, path, value) => {
	const clone = structuredClone(currentConfig)
	const segments = path.split('.')
	let cursor = clone
	for (const segment of segments.slice(0, -1)) {
		if (!cursor[segment] || typeof cursor[segment] !== 'object') cursor[segment] = {}
		cursor = cursor[segment]
	}
	cursor[segments.at(-1)] = value
	return saveConfig(clone)
}

export const configPath = CONFIG_PATH
