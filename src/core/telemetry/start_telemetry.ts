import { MySQL2Instrumentation } from '@opentelemetry/instrumentation-mysql2'
import { UndiciInstrumentation } from '@opentelemetry/instrumentation-undici'
import { NodeSDK } from '@opentelemetry/sdk-node'
import { register } from 'import-in-the-middle/register-hooks.mjs'
import { discordRequestName } from './discord_request_name.ts'
import { redactDiscordUrl } from './redact_discord_url.ts'
import { telemetryState } from './telemetry_state.ts'

const DEFAULT_SERVICE_NAME = 'userbot'

/**
 * Démarre OpenTelemetry (traces, logs, métriques en OTLP) si `OTEL_EXPORTER_OTLP_ENDPOINT` est
 * défini ; sinon ne fait rien. Le SDK lit lui-même les variables `OTEL_*` (en-têtes,
 * protocole, échantillonnage). À appeler avant tout import de mysql2 (`node --import`).
 */
export function startTelemetry(env: Readonly<NodeJS.ProcessEnv>): boolean {
	const endpoint = env.OTEL_EXPORTER_OTLP_ENDPOINT
	if (endpoint === undefined || endpoint.trim() === '' || telemetryState.sdk !== null) {
		return false
	}
	// Le bot est en modules ES : mysql2 n'est instrumenté que si l'import est intercepté.
	register({ include: ['mysql2'] })
	const sdk = new NodeSDK({
		serviceName: env.OTEL_SERVICE_NAME ?? DEFAULT_SERVICE_NAME,
		instrumentations: [
			new MySQL2Instrumentation(),
			new UndiciInstrumentation({
				requestHook: (span, request) => {
					span.updateName(
						discordRequestName(request.method, request.origin, request.path),
					)
					span.setAttributes({
						'url.full': redactDiscordUrl(`${request.origin}${request.path}`),
						'url.path': redactDiscordUrl(request.path),
					})
				},
			}),
		],
	})
	sdk.start()
	telemetryState.sdk = sdk
	return true
}
