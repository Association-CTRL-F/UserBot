/** Clés de modèles connues, avec leur rôle (affiché dans l'autocomplétion de `/form`). */
export const TEMPLATE_KEYS = {
	ban: 'Message privé envoyé à un membre banni',
	warn: 'Message privé envoyé à un membre averti',
	mute: 'Message privé envoyé à un membre rendu muet',
	unmute: 'Message privé envoyé à un membre qui retrouve la parole',
	config: 'Formulaire envoyé en message privé par /config',
	configDescription: 'Précisions affichées avec le formulaire /config',
	upgrade: 'Formulaire envoyé en message privé par /upgrade',
	upgradeDescription: 'Précisions affichées avec le formulaire /upgrade',
	ban_scam: 'Message privé envoyé à un membre banni pour compte compromis',
} as const

export type TemplateKey = keyof typeof TEMPLATE_KEYS
