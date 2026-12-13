import { Worker } from 'node:worker_threads'

const ALLOWED_EXPRESSION = /^[0-9A-Za-z_+\-*/%^().,\s\[\]]+$/
const BLOCKED_TOKENS =
	/\b(import|createUnit|evaluate|parse|simplify|derivative|resolve|map|forEach|concat|range)\b/i

export const calculateSafely = (expression, { timeoutMs = 2500 } = {}) => {
	if (typeof expression !== 'string' || expression.length < 1 || expression.length > 200) {
		return Promise.reject(new Error('Le calcul doit contenir entre 1 et 200 caractères'))
	}
	if (!ALLOWED_EXPRESSION.test(expression) || BLOCKED_TOKENS.test(expression)) {
		return Promise.reject(new Error('Le calcul contient une syntaxe interdite'))
	}

	return new Promise((resolve, reject) => {
		const worker = new Worker(new URL('./calculatorWorker.js', import.meta.url), {
			workerData: { expression },
		})
		const timeout = setTimeout(() => {
			void worker.terminate()
			reject(new Error('Le calcul a dépassé la durée maximale'))
		}, timeoutMs)
		timeout.unref?.()
		worker.once('message', (message) => {
			clearTimeout(timeout)
			void worker.terminate()
			if (message.ok) resolve(message.output)
			else reject(new Error(message.error))
		})
		worker.once('error', (error) => {
			clearTimeout(timeout)
			reject(error)
		})
	})
}
