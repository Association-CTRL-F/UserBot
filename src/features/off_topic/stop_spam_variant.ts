import type { OffTopicVariant } from './off_topic_variant.ts'

export const stopSpamVariant: OffTopicVariant = {
	title: 'Spam',
	buildDescription: () =>
		'Merci de ne pas spammer ton message dans plusieurs salons.\nSi nous constatons à nouveau ce genre de pratique, nous sanctionnerons sans avertissement préalable.\nMerci également de relire notre règlement.',
	refusalForBot: 'Tu ne peux pas déclarer les messages du bot comme spam 😕',
	refusalForSelf: 'Tu ne peux pas déclarer ton propre message comme spam 😕',
	dmBlocked:
		"Spam non déclaré 😬\nL'utilisateur m'a sûrement bloqué / désactivé les messages provenant du serveur",
	success: 'Spam déclaré 👌',
}
