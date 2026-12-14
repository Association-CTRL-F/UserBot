export const SHIFUMI_CHOICES = ['pierre', 'feuille', 'ciseaux'] as const

export type ShifumiChoice = (typeof SHIFUMI_CHOICES)[number]
