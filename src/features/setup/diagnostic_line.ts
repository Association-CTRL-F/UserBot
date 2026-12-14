export type DiagnosticLine = {
	readonly status: 'ok' | 'warning' | 'error' | 'skipped'
	readonly label: string
	readonly detail?: string
}
