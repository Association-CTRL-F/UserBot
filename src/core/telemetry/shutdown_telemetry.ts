import { telemetryState } from './telemetry_state.ts'

const FLUSH_TIMEOUT_MS = 5_000

/** Envoie les traces et logs en attente puis arrête le SDK ; ne bloque jamais l'arrêt du bot. */
export async function shutdownTelemetry(): Promise<void> {
	const { sdk } = telemetryState
	if (sdk === null) {
		return
	}
	telemetryState.sdk = null
	const timeout = new Promise<void>((resolve) => {
		setTimeout(resolve, FLUSH_TIMEOUT_MS).unref()
	})
	await Promise.race([sdk.shutdown().catch(() => undefined), timeout])
}
