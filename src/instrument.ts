// Chargé avant le bot (`node --import ./src/instrument.ts src/main.ts`) : OpenTelemetry doit
// intercepter mysql2 avant son premier import. Sans OTEL_EXPORTER_OTLP_ENDPOINT, ne fait rien.
import { startTelemetry } from './core/telemetry/start_telemetry.ts'

startTelemetry(process.env)
