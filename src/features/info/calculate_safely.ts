import { Worker } from 'node:worker_threads'
import { CalculatorError } from './calculator_error.ts'
import { calculatorWorkerMessageSchema } from './calculator_worker_message.ts'
import { validateExpression } from './validate_expression.ts'

const DEFAULT_TIMEOUT_MS = 2500
/** Garde-fou sur le chargement du worker lui-même (mathjs), avant le début du calcul. */
const STARTUP_TIMEOUT_MS = 15_000

type CalculateOptions = {
	/** Durée maximale du calcul, mesurée une fois le worker prêt. */
	readonly timeoutMs?: number
}

/**
 * Évalue une expression mathjs dans un worker isolé (liste blanche de caractères, liste noire
 * de fonctions, durée et taille de sortie limitées). Lève `CalculatorError` si elle est refusée.
 */
export async function calculateSafely(
	expression: string,
	options: Readonly<CalculateOptions> = {},
): Promise<string> {
	validateExpression(expression)
	const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
	return await new Promise((resolve, reject) => {
		const worker = new Worker(new URL('./calculator_worker.ts', import.meta.url), {
			workerData: { expression },
		})
		let timeout = setTimeout(() => {
			void worker.terminate()
			reject(new CalculatorError('Le calcul a dépassé la durée maximale'))
		}, STARTUP_TIMEOUT_MS)
		const finish = (): void => {
			clearTimeout(timeout)
			void worker.terminate()
		}
		worker.on('message', (raw: unknown) => {
			const message = calculatorWorkerMessageSchema.safeParse(raw)
			if (!message.success) {
				finish()
				reject(new CalculatorError('Réponse invalide du calcul'))
			} else if ('ready' in message.data) {
				clearTimeout(timeout)
				timeout = setTimeout(() => {
					void worker.terminate()
					reject(new CalculatorError('Le calcul a dépassé la durée maximale'))
				}, timeoutMs)
			} else if (message.data.ok) {
				finish()
				resolve(message.data.output)
			} else {
				finish()
				reject(new CalculatorError(message.data.error))
			}
		})
		worker.once('error', (error) => {
			finish()
			reject(error instanceof Error ? error : new Error('Échec du worker de calcul'))
		})
	})
}
