import { SpanStatusCode } from '@opentelemetry/api'
import type { Span } from '@opentelemetry/api'

/** Note une erreur sur une trace (exception + statut ERROR), sans la relancer. */
export function recordSpanError(span: Span, error: unknown): void {
	span.recordException(error instanceof Error ? error : String(error))
	span.setStatus({
		code: SpanStatusCode.ERROR,
		message: error instanceof Error ? error.message : String(error),
	})
}
