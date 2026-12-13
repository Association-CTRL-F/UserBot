import { parentPort, workerData } from 'node:worker_threads'
import { create, all } from 'mathjs'

const math = create(all, { number: 'number', predictable: true })
const disabledNames = ['import', 'createUnit']
const disabledFunctions = Object.fromEntries(
	disabledNames.map((name) => [
		name,
		() => {
			throw new Error(`Fonction interdite : ${name}`)
		},
	]),
)

math.import(disabledFunctions, { override: true })

try {
	const result = math.evaluate(workerData.expression)
	const output = typeof result === 'string' ? result : String(result)
	if (output.length > 2000) throw new Error('Résultat trop volumineux')
	parentPort.postMessage({ ok: true, output })
} catch (error) {
	parentPort.postMessage({ ok: false, error: error.message })
}
