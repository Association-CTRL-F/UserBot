import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { normalizeSpamText } from './normalize_spam_text.ts'
import { spamTextSimilarity } from './spam_text_similarity.ts'

type TextCase = {
	readonly name: string
	readonly a: string
	readonly b: string
	readonly match: boolean
	readonly reason: string
	readonly score: number
}

// Attendus enregistrés depuis l'ancienne implémentation JavaScript (dossier legacy/, supprimé après la bascule, voir l'historique git).
const cases: readonly TextCase[] = [
	{
		name: 'texte identique long',
		a: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
		b: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'casse et accents différents',
		a: "Rejoignez notre serveur pour gagner de l'argent facilement",
		b: "REJOIGNEZ NOTRE SERVEUR POUR GAGNER DE L'ARGENT FACILEMENT",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'accents retirés',
		a: 'Vérifiez votre compte à nouveau pour éviter la suspension définitive',
		b: 'Verifiez votre compte a nouveau pour eviter la suspension definitive',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'caractères invisibles (zero-width)',
		a: "gagner\u200b de l'argent\u200d facilement ici maintenant sans effort",
		b: "gagner de l'argent facilement ici maintenant sans effort",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'emojis différents autour',
		a: "🔥🔥 Gagne de l'argent facilement avec ce lien magique 🔥",
		b: "💰 Gagne de l'argent facilement avec ce lien magique 💰",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'liens différents',
		a: 'Regarde ce super site https://evil.com/aaa pour gagner des cadeaux gratuits',
		b: 'Regarde ce super site https://evil.org/bbb pour gagner des cadeaux gratuits',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'invitations différentes',
		a: 'Rejoins discord.gg/abc123 pour des cadeaux gratuits tous les jours',
		b: 'Rejoins discord.gg/xyz789 pour des cadeaux gratuits tous les jours',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'mentions différentes',
		a: "<@123456789012345678> regarde ça pour de l'argent facile et rapide",
		b: "<@987654321098765432> regarde ça pour de l'argent facile et rapide",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'salon et rôle en marqueurs',
		a: 'Allez voir <#123456789012345678> avec <@&111111111111111111> pour un cadeau',
		b: 'Allez voir <#222222222222222222> avec <@&333333333333333333> pour un cadeau',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'domaine sans schéma',
		a: 'Visitez www.gagner-vite.com pour recevoir vos cadeaux exclusifs',
		b: 'Visitez promo.autre-site.fr/offre pour recevoir vos cadeaux exclusifs',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'suffixe aléatoire (1 mot)',
		a: 'Free nitro gift click now x8k2j4h1',
		b: 'Free nitro gift click now p9w3z7q5',
		match: true,
		reason: 'random_suffix',
		score: 1,
	},
	{
		name: 'suffixe aléatoire (2 mots)',
		a: 'Free nitro gift click now x8k2j4h1 zz9aa3bb2',
		b: 'Free nitro gift click now p9w3z7q5 qq1ww2ee3',
		match: true,
		reason: 'random_suffix',
		score: 1,
	},
	{
		name: 'suffixe aléatoire trop court pour matcher',
		a: 'ab x8k2j4h1',
		b: 'ab p9w3z7q5',
		match: false,
		reason: 'too_short_for_fuzzy',
		score: 0,
	},
	{
		name: 'même texte, fin différente (mots)',
		a: 'vente de comptes premium pas chers contactez moi en privé vite',
		b: 'vente de comptes premium pas chers contactez moi en privé ici',
		match: true,
		reason: 'same_text_random_tail',
		score: 0.96,
	},
	{
		name: 'même texte, fin différente (3 mots)',
		a: 'bonjour tout le monde je vends des comptes netflix pas chers merci beaucoup',
		b: 'bonjour tout le monde je vends des comptes netflix pas chers à bientôt les amis',
		match: true,
		reason: 'same_text_random_tail',
		score: 0.96,
	},
	{
		name: 'fin différente trop longue',
		a: "bonjour tout le monde je vends des comptes netflix pas chers aujourd'hui",
		b: 'bonjour tout le monde je vends des comptes netflix pas chers xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
		match: true,
		reason: 'same_prefix',
		score: 0.9,
	},
	{
		name: 'même début long puis divergence',
		a: 'Salut tout le monde je suis nouveau ici et je voulais vous présenter mon projet de bot discord incroyable',
		b: 'Salut tout le monde je suis nouveau ici et je voulais vous demander une toute autre question sur windows',
		match: false,
		reason: 'different_text',
		score: 0.5853658536585366,
	},
	{
		name: 'petite faute dans un long texte',
		a: 'Vente de comptes premium Netflix Spotify Disney à petit prix contactez-moi vite en privé',
		b: 'Vente de comptes premium Netflix Spotify Disney à petit prix contactez-moi vite en priver',
		match: true,
		reason: 'same_text_random_tail',
		score: 0.96,
	},
	{
		name: 'mot remplacé au milieu',
		a: "Offre exclusive limitée aujourd'hui seulement cliquez sur le lien pour recevoir votre récompense gratuite",
		b: 'Offre exclusive limitée demain seulement cliquez sur le lien pour recevoir votre récompense gratuite',
		match: true,
		reason: 'same_tokens',
		score: 0.9230769230769231,
	},
	{
		name: 'mots réordonnés',
		a: 'gagnez argent facilement rapide maison travail internet ordinateur connexion',
		b: 'ordinateur connexion internet travail maison rapide facilement argent gagnez',
		match: true,
		reason: 'same_tokens',
		score: 1,
	},
	{
		name: 'texte court identique',
		a: 'salut',
		b: 'salut',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'texte court différent',
		a: 'salut',
		b: 'bonjour',
		match: false,
		reason: 'too_short_for_fuzzy',
		score: 0,
	},
	{
		name: 'un texte vide',
		a: '',
		b: 'bonjour tout le monde',
		match: false,
		reason: 'empty_text',
		score: 0,
	},
	{ name: 'deux textes vides', a: '', b: '', match: false, reason: 'empty_text', score: 0 },
	{
		name: 'textes courts proches',
		a: 'merci beaucoup pour ton aide',
		b: "merci beaucoup pour l'aide",
		match: true,
		reason: 'same_text_random_tail',
		score: 0.96,
	},
	{
		name: 'conversation normale distincte',
		a: "Salut, quelqu'un peut m'aider avec mon PC qui plante au démarrage depuis hier soir ?",
		b: 'Quelle carte graphique me conseillez-vous pour un budget de 300 euros maximum pour jouer ?',
		match: false,
		reason: 'different_text',
		score: 0.07272727272727272,
	},
	{
		name: 'conversation, même sujet reformulé',
		a: 'Mon PC plante au démarrage depuis hier, je ne comprends pas pourquoi cela arrive',
		b: "Depuis hier mon ordinateur ne démarre plus correctement, quelqu'un a une idée de la cause ?",
		match: false,
		reason: 'different_text',
		score: 0.3,
	},
	{
		name: 'ok merci / ok merci beaucoup',
		a: 'ok merci',
		b: 'ok merci beaucoup',
		match: false,
		reason: 'too_short_for_fuzzy',
		score: 0,
	},
	{
		name: 'réponses courtes différentes',
		a: 'oui',
		b: 'non',
		match: false,
		reason: 'too_short_for_fuzzy',
		score: 0,
	},
	{
		name: 'chiffres seuls différents',
		a: '123456789012345678901234567890',
		b: '123456789012345678901234567891',
		match: true,
		reason: 'fuzzy_text',
		score: 0.9666666666666667,
	},
	{
		name: 'bloc de code ignoré',
		a: '```js\nconsole.log("hello world from the spam bot today")\n```',
		b: 'console.log("hello world from the spam bot today")',
		match: true,
		reason: 'same_tokens',
		score: 1,
	},
	{
		name: 'répétition lol',
		a: 'lol lol lol lol lol',
		b: 'lol lol lol lol lol lol',
		match: true,
		reason: 'same_text_random_tail',
		score: 0.96,
	},
	{
		name: 'cyrillique identique',
		a: 'Привет всем, заработайте деньги прямо сейчас без вложений и усилий',
		b: 'Привет всем, заработайте деньги прямо сейчас без вложений и усилий',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'cyrillique différent',
		a: 'Привет всем, заработайте деньги прямо сейчас без вложений и усилий',
		b: 'Добрый день, подскажите как настроить роутер для домашней сети пожалуйста',
		match: false,
		reason: 'different_text',
		score: 0.10526315789473684,
	},
	{
		name: 'japonais identique',
		a: '今すぐ無料でギフトを受け取るにはこのリンクをクリックしてください',
		b: '今すぐ無料でギフトを受け取るにはこのリンクをクリックしてください',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'hash aléatoires seuls différents',
		a: 'a8f3k2j9d7s6 q1w2e3r4t5y6',
		b: 'z9x8c7v6b5n4 m1k2l3j4h5g6',
		match: false,
		reason: 'different_text',
		score: 0,
	},
	{
		name: 'liens seuls différents',
		a: 'https://a.com/x https://b.com/y',
		b: 'https://c.com/z https://d.com/w',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'même lien seul',
		a: 'https://evil.com/steal',
		b: 'https://evil.com/steal',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: "phrase d'arnaque avec lien variable",
		a: 'Hey I am giving away free steam gifts check https://steam-gift.ru/a1b2c3 hurry up',
		b: 'Hey I am giving away free steam gifts check https://steam-gift.ru/z9y8x7 hurry up',
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'arnaque avec pseudo variable en fin',
		a: 'Hello friends, I need help to sell my old phone message me now Alex2231',
		b: 'Hello friends, I need help to sell my old phone message me now Marie9982',
		match: true,
		reason: 'random_suffix',
		score: 1,
	},
	{
		name: 'questions techniques différentes',
		a: 'Comment faire pour activer le TPM 2.0 dans le BIOS de ma carte mère MSI B450 ?',
		b: 'Comment faire pour activer le XMP dans le BIOS de ma carte mère ASUS B550 ?',
		match: false,
		reason: 'different_text',
		score: 0.7862068965517242,
	},
	{
		name: 'longue phrase partageant beaucoup de mots',
		a: 'je cherche un processeur pas trop cher pour faire du montage vidéo et un peu de jeu avec une bonne carte graphique',
		b: 'je cherche une carte graphique pas trop chère pour faire du montage vidéo et un peu de jeu avec un bon processeur',
		match: true,
		reason: 'same_tokens',
		score: 0.9327354260089686,
	},
	{
		name: 'texte avec saut de ligne et espaces',
		a: "Gagne   de l'argent\n\n facilement   ici maintenant sans effort",
		b: "Gagne de l'argent facilement ici maintenant sans effort",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'ponctuation différente',
		a: "Gagnez de l'argent facilement !!! Ici, maintenant, sans effort ???",
		b: "Gagnez de l'argent facilement... Ici maintenant sans effort",
		match: true,
		reason: 'exact_text',
		score: 1,
	},
]

describe('spamTextSimilarity (caractérisation du comportement historique)', () => {
	for (const testCase of cases) {
		test(testCase.name, () => {
			const result = spamTextSimilarity(
				normalizeSpamText(testCase.a),
				normalizeSpamText(testCase.b),
			)
			assert.equal(result.match, testCase.match)
			assert.equal(result.reason, testCase.reason)
			assert.ok(Math.abs(result.score - testCase.score) < 1e-9, `score ${result.score}`)
		})
	}

	test('la comparaison de textes est symétrique pour les cas de référence', () => {
		for (const testCase of cases) {
			const a = normalizeSpamText(testCase.a)
			const b = normalizeSpamText(testCase.b)
			assert.equal(
				spamTextSimilarity(a, b).match,
				spamTextSimilarity(b, a).match,
				testCase.name,
			)
		}
	})
})
