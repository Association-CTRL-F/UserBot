import { inspect } from 'node:util'
import { emitLogRecord } from '../telemetry/emit_log_record.ts'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal'

export type LogContext = Readonly<Record<string, unknown>>

export type Logger = {
	readonly debug: (context: LogContext, message: string) => void
	readonly info: (context: LogContext, message: string) => void
	readonly warn: (context: LogContext, message: string) => void
	readonly error: (context: LogContext, message: string) => void
	readonly fatal: (context: LogContext, message: string) => void
}

type LoggerOptions = {
	readonly level: LogLevel
	readonly pretty: boolean
}

const LEVEL_WEIGHTS = { debug: 10, info: 20, warn: 30, error: 40, fatal: 50 } as const

function serializeError(error: Error): Record<string, unknown> {
	const code = 'code' in error ? error.code : undefined
	return {
		name: error.name,
		message: error.message,
		code,
		stack: error.stack,
		cause: error.cause instanceof Error ? serializeError(error.cause) : error.cause,
	}
}

function normalize(context: LogContext): Record<string, unknown> {
	return Object.fromEntries(
		Object.entries(context).map(([key, value]) => [
			key,
			value instanceof Error ? serializeError(value) : value,
		]),
	)
}

export function createLogger(options: Readonly<LoggerOptions>): Logger {
	const threshold = LEVEL_WEIGHTS[options.level]

	const write = (level: LogLevel, context: LogContext, message: string): void => {
		if (LEVEL_WEIGHTS[level] < threshold) {
			return
		}
		const normalized = normalize(context)
		const record = { time: new Date().toISOString(), level, message, ...normalized }
		emitLogRecord(level, message, normalized)
		const output = options.pretty
			? `${record.time} ${level.toUpperCase()} ${message} ${inspect(record, { colors: true, depth: 5 })}`
			: JSON.stringify(record)

		if (level === 'error' || level === 'fatal') {
			console.error(output)
		} else if (level === 'warn') {
			console.warn(output)
		} else {
			console.log(output)
		}
	}

	return {
		debug: (context, message) => {
			write('debug', context, message)
		},
		info: (context, message) => {
			write('info', context, message)
		},
		warn: (context, message) => {
			write('warn', context, message)
		},
		error: (context, message) => {
			write('error', context, message)
		},
		fatal: (context, message) => {
			write('fatal', context, message)
		},
	}
}
