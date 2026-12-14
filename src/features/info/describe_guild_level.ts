export type GuildLevelKind = 'verification' | 'mfa' | 'boost'

const LABELS: Readonly<Record<GuildLevelKind, Readonly<Record<number, string>>>> = {
	verification: {
		0: 'Non spécifié',
		1: 'Faible : email vérifié requis',
		2: 'Moyen : sur Discord depuis 5 minutes',
		3: 'Élevé : sur le serveur depuis 10 minutes',
		4: 'Très élevé : numéro de téléphone vérifié',
	},
	mfa: { 0: 'Désactivé', 1: 'Activé' },
	boost: { 0: 'Aucun Boost', 1: 'Niveau 1', 2: 'Niveau 2', 3: 'Niveau 3' },
}

/** Libellé français d'un niveau de serveur (vérification, A2F, boost) ; « Inconnu » sinon. */
export function describeGuildLevel(kind: GuildLevelKind, value: number): string {
	return LABELS[kind][value] ?? 'Inconnu'
}
