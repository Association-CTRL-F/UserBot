import { InvalidEnvironmentError } from './invalid_environment_error.ts'
import { envSchema } from './env_schema.ts'
import type { Env } from './env_schema.ts'

type RawEnv = Readonly<Record<string, string | undefined>>

/** Les variables vides (`FOO=`) sont traitées comme absentes, sauf DB_PASS. */
function withoutEmptyValues(raw: RawEnv): Record<string, string> {
	const entries = Object.entries(raw).filter(
		(entry): entry is [string, string] =>
			entry[1] !== undefined && (entry[1] !== '' || entry[0] === 'DB_PASS'),
	)
	return Object.fromEntries(entries)
}

export function loadEnv(raw: RawEnv = process.env): Env {
	const result = envSchema.safeParse(withoutEmptyValues(raw))
	if (result.success) {
		return result.data
	}
	const issues = result.error.issues.map(
		(issue) => `${issue.path.join('.') || 'environnement'} (${issue.message})`,
	)
	throw new InvalidEnvironmentError(`Environnement invalide : ${issues.join(', ')}`)
}
