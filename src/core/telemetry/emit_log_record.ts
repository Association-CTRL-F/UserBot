import { logs, SeverityNumber } from '@opentelemetry/api'
import type { LogLevel } from '../logger/logger.ts'
import { toLogAttributes } from './to_log_attributes.ts'

const SEVERITIES: Readonly<Record<LogLevel, SeverityNumber>> = {
	debug: SeverityNumber.DEBUG,
	info: SeverityNumber.INFO,
	warn: SeverityNumber.WARN,
	error: SeverityNumber.ERROR,
	fatal: SeverityNumber.FATAL,
}

/**
 * Transmet une ligne de log à OpenTelemetry, rattachée à la trace en cours s'il y en a une.
 * Sans SDK démarré, l'API ne fait rien.
 */
export function emitLogRecord(
	level: LogLevel,
	message: string,
	context: Readonly<Record<string, unknown>>,
): void {
	logs.getLogger('userbot').emit({
		severityNumber: SEVERITIES[level],
		severityText: level.toUpperCase(),
		body: message,
		attributes: toLogAttributes(context),
	})
}
