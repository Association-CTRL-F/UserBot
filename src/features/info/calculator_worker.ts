import { parentPort, workerData } from 'node:worker_threads'
import { all, create } from 'mathjs'
import { z } from 'zod'

const MAX_OUTPUT_LENGTH = 2000
const DISABLED_NAMES = ['import', 'createUnit']

if (all === undefined) {
	throw new Error('mathjs indisponible')
}
const math = create(all, { number: 'number', predictable: true })
math.import(
	Object.fromEntries(
		DISABLED_NAMES.map((name) => [
			name,
			() => {
				throw new Error(`Fonction interdite : ${name}`)
			},
		]),
	),
	{ override: true },
)

function describeError(error: unknown): string {
	return error instanceof Error ? error.message : 'Erreur inconnue'
}

parentPort?.postMessage({ ready: true })
const input = z.object({ expression: z.string() }).safeParse(workerData)
try {
	if (!input.success) {
		throw new Error('Entrée invalide')
	}
	const result: unknown = math.evaluate(input.data.expression)
	const output = typeof result === 'string' ? result : String(result)
	if (output.length > MAX_OUTPUT_LENGTH) {
		throw new Error('Résultat trop volumineux')
	}
	parentPort?.postMessage({ ok: true, output })
} catch (error) {
	parentPort?.postMessage({ ok: false, error: describeError(error) })
}
