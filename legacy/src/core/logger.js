import { randomUUID } from 'node:crypto'

import { inspect } from 'node:util'

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40, fatal: 50 }
const currentLevel = LEVELS[(process.env.LOG_LEVEL || 'info').toLowerCase()] ?? LEVELS.info

const serializeError = (error) => {
	if (!(error instanceof Error)) return error
	return {
		name: error.name,
		message: error.message,
		stack: error.stack,
		code: error.code,
		cause: error.cause instanceof Error ? serializeError(error.cause) : error.cause,
	}
}

const normalize = (value) => {
	if (value instanceof Error) return serializeError(value)
	if (value && typeof value === 'object' && !Array.isArray(value)) {
		return Object.fromEntries(
			Object.entries(value).map(([key, item]) => [
				key,
				item instanceof Error ? serializeError(item) : item,
			]),
		)
	}
	return value
}

const write = (level, context, message) => {
	if (LEVELS[level] < currentLevel) return
	const record = {
		time: new Date().toISOString(),
		level,
		message: message || (typeof context === 'string' ? context : undefined),
		...(typeof context === 'string' ? {} : normalize(context)),
	}

	const output =
		process.env.LOG_PRETTY === 'true'
			? `${record.time} ${level.toUpperCase()} ${record.message || ''} ${inspect(record, { colors: true, depth: 5 })}`
			: JSON.stringify(record)

	if (level === 'error' || level === 'fatal') console.error(output)
	else if (level === 'warn') console.warn(output)
	else console.log(output)
}

export const logger = Object.freeze({
	debug: (context, message) => write('debug', context, message),
	info: (context, message) => write('info', context, message),
	warn: (context, message) => write('warn', context, message),
	error: (context, message) => write('error', context, message),
	fatal: (context, message) => write('fatal', context, message),
})

export const createCorrelationId = () => randomUUID().split('-')[0].toUpperCase()
