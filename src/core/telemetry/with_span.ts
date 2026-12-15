import { SpanStatusCode, trace } from '@opentelemetry/api'
import type { Attributes, Span, SpanKind } from '@opentelemetry/api'

type SpanOptions = {
	readonly kind?: SpanKind
	readonly attributes?: Attributes
}

const tracer = trace.getTracer('userbot')

/**
 * Exécute `run` dans une trace nommée `name` : les requêtes SQL, appels HTTP et logs émis
 * pendant `run` y sont rattachés. Une erreur est notée sur la trace puis relancée. Sans SDK
 * démarré, l'API OpenTelemetry ne fait rien.
 */
export function withSpan<T>(
	name: string,
	options: Readonly<SpanOptions>,
	run: (span: Span) => Promise<T>,
): Promise<T> {
	return tracer.startActiveSpan(name, options, async (span) => {
		try {
			return await run(span)
		} catch (error) {
			span.recordException(error instanceof Error ? error : String(error))
			span.setStatus({ code: SpanStatusCode.ERROR })
			throw error
		} finally {
			span.end()
		}
	})
}
