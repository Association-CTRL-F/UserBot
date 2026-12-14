import { PermissionFlagsBits } from 'discord.js'
import type { Guild } from 'discord.js'
import { sql } from 'kysely'
import type { Kysely } from 'kysely'
import type { AppContext } from '../../app/app_context.ts'
import { MIN_SCHEMA_VERSION } from '../../core/database/min_schema_version.ts'
import { readSchemaVersion } from '../../core/database/read_schema_version.ts'
import { checkJoinBanEmotes } from './check_join_ban_emotes.ts'
import { describeJoinTimeout } from './describe_join_timeout.ts'
import { checkStuckItems } from './check_stuck_items.ts'
import { checkTemplates } from './check_templates.ts'
import type { DiagnosticLine } from './diagnostic_line.ts'

const REQUIRED_PERMISSIONS = [
	['ViewChannel', PermissionFlagsBits.ViewChannel],
	['SendMessages', PermissionFlagsBits.SendMessages],
	['ManageMessages', PermissionFlagsBits.ManageMessages],
	['ManageRoles', PermissionFlagsBits.ManageRoles],
	['BanMembers', PermissionFlagsBits.BanMembers],
	['ModerateMembers', PermissionFlagsBits.ModerateMembers],
] as const

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error)
}

async function pingDatabase<TDatabase>(
	label: string,
	db: Kysely<TDatabase>,
): Promise<DiagnosticLine> {
	try {
		await sql`select 1`.execute(db)
		return { status: 'ok', label }
	} catch (error) {
		return { status: 'error', label, detail: errorMessage(error) }
	}
}

async function checkSchema(context: AppContext): Promise<DiagnosticLine> {
	try {
		const version = await readSchemaVersion(context.db.userbot)
		return {
			status: version >= MIN_SCHEMA_VERSION ? 'ok' : 'error',
			label: `Schéma SQL v${version} (minimum v${MIN_SCHEMA_VERSION})`,
		}
	} catch (error) {
		return { status: 'error', label: 'Schéma SQL', detail: errorMessage(error) }
	}
}

async function resolves(fetch: () => Promise<unknown>): Promise<boolean> {
	try {
		return (await fetch()) !== null
	} catch {
		return false
	}
}

async function checkId(
	label: string,
	id: string | null,
	fetch: (id: string) => Promise<unknown>,
): Promise<DiagnosticLine> {
	if (id === null) {
		return { status: 'skipped', label: `${label} non configuré` }
	}
	return { status: (await resolves(() => fetch(id))) ? 'ok' : 'error', label }
}

async function checkManagerList(
	guild: Guild,
	name: string,
	ids: readonly string[],
): Promise<DiagnosticLine> {
	if (ids.length === 0) {
		return { status: 'skipped', label: `Liste ${name} vide` }
	}
	const results = await Promise.all(
		ids.map(async (id) => ({ id, found: await resolves(() => guild.channels.fetch(id)) })),
	)
	const missing = results.filter((result) => !result.found).map((result) => result.id)
	return {
		status: missing.length === 0 ? 'ok' : 'error',
		label: `Liste ${name} (${ids.length - missing.length}/${ids.length})`,
		...(missing.length > 0 && { detail: `introuvables : ${missing.join(', ')}` }),
	}
}

function checkBotPermissions(guild: Guild): DiagnosticLine {
	const permissions = guild.members.me?.permissions
	const missing = REQUIRED_PERMISSIONS.filter(([, flag]) => !permissions?.has(flag)).map(
		([name]) => name,
	)
	return {
		status: missing.length === 0 ? 'ok' : 'error',
		label: 'Permissions essentielles du bot',
		...(missing.length > 0 && { detail: `manquantes : ${missing.join(', ')}` }),
	}
}

export async function runDiagnostics(
	context: AppContext,
	guild: Guild,
): Promise<readonly DiagnosticLine[]> {
	const config = context.config.current.guild
	const [databases, schema, channels, roles, managers, emotes, templates, stuck] =
		await Promise.all([
			Promise.all([
				pingDatabase('Base userbot', context.db.userbot),
				pingDatabase('Base moderation', context.db.moderation),
				pingDatabase('Base urls_api', context.db.urlsApi),
			]),
			checkSchema(context),
			Promise.all(
				Object.entries(config.channels).map(([key, id]) =>
					checkId(`Salon ${key}`, id, (value) => guild.channels.fetch(value)),
				),
			),
			Promise.all(
				Object.entries(config.roles).map(([key, id]) =>
					checkId(`Rôle ${key}`, id, (value) => guild.roles.fetch(value)),
				),
			),
			Promise.all(
				Object.entries(config.managers).map(([key, ids]) =>
					checkManagerList(guild, key, ids),
				),
			),
			checkJoinBanEmotes(context),
			checkTemplates(context),
			checkStuckItems(context),
		])

	const discord: DiagnosticLine = {
		status: context.client.isReady() ? 'ok' : 'error',
		label: `Connexion Discord (ping WebSocket ${context.client.ws.ping} ms)`,
	}
	const scheduler: DiagnosticLine = {
		status: context.scheduler.isRunning ? 'ok' : 'error',
		label: 'Tâches planifiées',
	}
	return [
		...databases,
		schema,
		discord,
		scheduler,
		...channels,
		...roles,
		...managers,
		checkBotPermissions(guild),
		describeJoinTimeout(config.TIMEOUT_JOIN),
		emotes,
		templates,
		...stuck,
	]
}
