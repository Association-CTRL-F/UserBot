import { z } from 'zod'

const requiredString = z.string({ error: 'manquante' }).trim().min(1, 'ne doit pas être vide')

const booleanFromString = z.enum(['true', 'false']).transform((value) => value === 'true')

export const envSchema = z
	.object({
		DISCORD_TOKEN: requiredString,
		// Développement : les commandes slash sont publiées sur ce serveur au lieu d'être globales.
		DISCORD_DEV_GUILD_ID: z
			.union([
				z.literal(''),
				z.string().regex(/^\d{17,20}$/, 'doit être un identifiant Discord'),
			])
			.optional()
			.transform((value) => (value === '' ? undefined : value)),
		DB_HOST: requiredString,
		DB_PORT: z.coerce.number().int().min(1).max(65535).default(3306),
		DB_USER: requiredString,
		// Un mot de passe vide est valide (XAMPP local), mais la variable doit exister.
		DB_PASS: z.string({ error: 'manquante' }),
		DB_NAME_USERBOT: requiredString,
		DB_NAME_MODERATION: requiredString,
		DB_NAME_URLS_API: requiredString,
		DB_POOL_SIZE: z.coerce.number().int().min(1).max(100).default(10),
		CONFIG_PATH: z.string().trim().min(1).default('./config/env/config.json'),
		HEALTH_PORT: z.coerce.number().int().min(0).max(65535).default(3000),
		// `/health/errors` répond 503 dès que ce nombre d'erreurs est logué sur la fenêtre.
		HEALTH_ERROR_THRESHOLD: z.coerce.number().int().min(1).default(5),
		HEALTH_ERROR_WINDOW_MINUTES: z.coerce.number().int().min(1).max(1440).default(15),
		SCHEDULER_INTERVAL_MS: z.coerce.number().int().min(100).default(10_000),
		LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error', 'fatal']).default('info'),
		LOG_PRETTY: booleanFromString.default(false),
		AUDIT_RETENTION_DAYS: z.coerce.number().int().min(1).default(180),
		TASK_HISTORY_RETENTION_DAYS: z.coerce.number().int().min(1).default(90),
		NODE_ENV: z.string().optional(),
	})
	.refine(
		(env) =>
			new Set([env.DB_NAME_USERBOT, env.DB_NAME_MODERATION, env.DB_NAME_URLS_API]).size === 3,
		{
			error: 'DB_NAME_USERBOT, DB_NAME_MODERATION et DB_NAME_URLS_API doivent être distinctes',
			path: ['DB_NAME_USERBOT'],
		},
	)

export type Env = z.infer<typeof envSchema>
