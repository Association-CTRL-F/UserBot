import type { AppContext } from '../app_context.ts'

/** Résultat de la résolution d'une interaction vers son handler. */
export type InteractionTarget =
	| {
			readonly status: 'found'
			readonly targetType: 'command' | 'component'
			/** Nom de la commande ou préfixe du composant, utilisé pour l'audit et les logs. */
			readonly targetId: string
			readonly permission: bigint | null
			readonly run: (context: AppContext) => Promise<void>
	  }
	| { readonly status: 'unknown' }
	| { readonly status: 'ignored' }
