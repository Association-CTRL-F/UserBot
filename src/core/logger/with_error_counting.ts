import type { ErrorWindow } from '../health/error_window.ts'
import type { Logger } from './logger.ts'

/** Logger identique qui note chaque ligne `error` ou `fatal` dans la fenêtre d'erreurs. */
export function withErrorCounting(logger: Logger, errors: ErrorWindow): Logger {
	return {
		...logger,
		error: (context, message) => {
			errors.record()
			logger.error(context, message)
		},
		fatal: (context, message) => {
			errors.record()
			logger.fatal(context, message)
		},
	}
}
