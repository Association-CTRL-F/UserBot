import type { NodeSDK } from '@opentelemetry/sdk-node'

/** SDK démarré par `src/instrument.ts` (avant le reste du bot), arrêté par `shutdownTelemetry`. */
export const telemetryState: { sdk: NodeSDK | null } = { sdk: null }
