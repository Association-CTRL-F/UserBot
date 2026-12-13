/** Clés de modèles connues, avec leur rôle (affiché dans la liste d'édition des modèles). */
export const TEMPLATE_KEYS = {
	ban: 'Message privé envoyé à un membre banni',
	warn: 'Message privé envoyé à un membre averti',
	mute: 'Message privé envoyé à un membre rendu muet',
	unmute: 'Message privé envoyé à un membre qui retrouve la parole',
	config: "Formulaire de demande d'aide pour une configuration",
	configDescription: "Texte d'introduction du formulaire de configuration",
	upgrade: "Formulaire de demande d'aide pour une mise à niveau",
	upgradeDescription: "Texte d'introduction du formulaire de mise à niveau",
	bvn: 'Message de bienvenue (commande /bvn)',
	faq_1: 'FAQ, partie 1 : rôles du staff',
	faq_2: 'FAQ, partie 2 : questions courantes',
	rules_1: 'Règlement, partie 1 : règles générales',
	rules_2: 'Règlement, partie 2 : règles des salons',
	rules_3: "Règlement, partie 3 : règles d'entraide",
	rules_4: 'Règlement, partie 4 : sanctions',
	ban_scam: 'Message privé envoyé à un membre banni pour compte compromis',
} as const

export type TemplateKey = keyof typeof TEMPLATE_KEYS
