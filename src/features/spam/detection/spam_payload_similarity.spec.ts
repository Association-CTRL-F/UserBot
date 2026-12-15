import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { createSpamPayload } from './spam_payload_factory.ts'
import type { PayloadSpec } from './spam_payload_factory.ts'
import { spamPayloadSimilarity } from './spam_payload_similarity.ts'

type PayloadCase = {
	readonly name: string
	readonly a: PayloadSpec
	readonly b: PayloadSpec
	readonly match: boolean
	readonly reason: string
	readonly score: number
}

// Attendus enregistrés depuis l'ancienne implémentation JavaScript (dossier legacy/, supprimé après la bascule, voir l'historique git).
// `visual` est une graine d'empreinte visuelle, `flips` le nombre de bits inversés (distance de Hamming).
const cases: readonly PayloadCase[] = [
	{
		name: 'même image exacte, sans texte',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		match: true,
		reason: 'same_attachments',
		score: 1,
	},
	{
		name: 'même image exacte, textes différents',
		a: {
			text: 'regarde ça lol',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'incroyable cette photo',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		match: true,
		reason: 'same_attachments_random_text',
		score: 1,
	},
	{
		name: 'image exacte identique + même texte long',
		a: {
			text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'images différentes, sans texte',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: true,
		reason: 'image_burst_empty_text',
		score: 0.72,
	},
	{
		name: 'image quasi identique (distance 5)',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'A', flips: 5, meta: null }],
		},
		match: true,
		reason: 'similar_image_visual_hash',
		score: 0.98046875,
	},
	{
		name: 'image quasi identique (distance 28, limite)',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'A', flips: 28, meta: null }],
		},
		match: true,
		reason: 'similar_image_visual_hash',
		score: 0.890625,
	},
	{
		name: 'images distantes (29) sans texte : rafale média',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'A', flips: 29, meta: null }],
		},
		match: true,
		reason: 'image_burst_empty_text',
		score: 0.72,
	},
	{
		name: 'image proche avec textes différents',
		a: {
			text: 'bonjour a tous',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'salut les amis',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'A', flips: 10, meta: null }],
		},
		match: true,
		reason: 'similar_image_random_text',
		score: 0.9609375,
	},
	{
		name: 'image différente avec texte significatif',
		a: {
			text: 'Voici la capture de mon problème de pilote graphique sous Windows 11 depuis la mise à jour',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'Regardez le résultat de mon benchmark après overclocking de ma carte graphique et du processeur',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'images différentes, textes faibles : rafale média',
		a: {
			text: 'lol',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'mdr',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: true,
		reason: 'image_burst_random_text',
		score: 0.72,
	},
	{
		name: 'image différente, un texte significatif',
		a: {
			text: 'lol',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'Voici la capture de mon problème de pilote graphique sous Windows 11 depuis la mise à jour',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'images sans empreinte visuelle (sharp absent), textes faibles',
		a: {
			text: 'x',
			attachments: [{ kind: 'image', hash: 'h1', visual: null, flips: 0, meta: null }],
		},
		b: {
			text: 'y',
			attachments: [{ kind: 'image', hash: 'h2', visual: null, flips: 0, meta: null }],
		},
		match: true,
		reason: 'image_burst_random_text',
		score: 0.72,
	},
	{
		name: 'album de 2 images identique',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'same_attachments',
		score: 1,
	},
	{
		name: 'album de 2 images, 1 hash commun sur 2',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'same_attachment_hash',
		score: 0.5,
	},
	{
		name: 'album de 3 images, 2 hashes communs sur 3 (0,67)',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
				{ kind: 'image', hash: 'h4', visual: 'D', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'same_image_album',
		score: 0.6666666666666666,
	},
	{
		name: 'album identique, textes différents',
		a: {
			text: 'regardez',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: 'wow incroyable',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'same_attachments_random_text',
		score: 1,
	},
	{
		name: 'album même ordre inversé',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'same_attachments',
		score: 1,
	},
	{
		name: 'album même métadonnées, hashes différents',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h4', visual: 'D', flips: 0, meta: 'm2' },
			],
		},
		match: true,
		reason: 'same_album_metadata',
		score: 0.86,
	},
	{
		name: 'album métadonnées, texte différent',
		a: {
			text: 'un',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: null, flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h2', visual: null, flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: 'deux',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: null, flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h4', visual: null, flips: 0, meta: 'm2' },
			],
		},
		match: true,
		reason: 'same_album_metadata_random_text',
		score: 0.86,
	},
	{
		name: 'album visuellement proche, hashes différents',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'A', flips: 6, meta: 'x1' },
				{ kind: 'image', hash: 'h4', visual: 'B', flips: 9, meta: 'x2' },
			],
		},
		match: true,
		reason: 'similar_image_album',
		score: 1,
	},
	{
		name: 'album visuellement proche, textes différents',
		a: {
			text: 'yo',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: 'hey',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'A', flips: 6, meta: 'x1' },
				{ kind: 'image', hash: 'h4', visual: 'B', flips: 9, meta: 'x2' },
			],
		},
		match: true,
		reason: 'similar_image_album_random_text',
		score: 1,
	},
	{
		name: 'albums de 2 et 3 images différentes : rafale média',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
				{ kind: 'image', hash: 'h4', visual: 'D', flips: 0, meta: null },
				{ kind: 'image', hash: 'h5', visual: 'E', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'image_burst_empty_text',
		score: 0.72,
	},
	{
		name: 'album 2 images différentes, texte faible',
		a: {
			text: 'a',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: 'b',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
				{ kind: 'image', hash: 'h4', visual: 'D', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'multi_image_album_random_text',
		score: 0.82,
	},
	{
		name: 'album 2 images différentes, textes vides',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
				{ kind: 'image', hash: 'h4', visual: 'D', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'multi_image_album_empty_text',
		score: 0.82,
	},
	{
		name: 'album 2 images différentes, texte significatif',
		a: {
			text: 'Voici la capture de mon problème de pilote graphique sous Windows 11 depuis la mise à jour',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
				{ kind: 'image', hash: 'h4', visual: 'D', flips: 0, meta: null },
			],
		},
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'même fichier non image',
		a: {
			text: '',
			attachments: [{ kind: 'file', hash: 'f1', visual: null, flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'file', hash: 'f1', visual: null, flips: 0, meta: null }],
		},
		match: true,
		reason: 'same_attachments',
		score: 1,
	},
	{
		name: 'même fichier, textes différents',
		a: {
			text: 'voici',
			attachments: [{ kind: 'file', hash: 'f1', visual: null, flips: 0, meta: null }],
		},
		b: {
			text: 'le fichier',
			attachments: [{ kind: 'file', hash: 'f1', visual: null, flips: 0, meta: null }],
		},
		match: true,
		reason: 'same_attachments_random_text',
		score: 1,
	},
	{
		name: 'fichiers différents, sans texte',
		a: {
			text: '',
			attachments: [{ kind: 'file', hash: 'f1', visual: null, flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'file', hash: 'f2', visual: null, flips: 0, meta: null }],
		},
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'fichier et image différents',
		a: {
			text: '',
			attachments: [{ kind: 'file', hash: 'f1', visual: null, flips: 0, meta: null }],
		},
		b: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'un seul hash commun parmi 3 images',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null },
				{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null },
				{ kind: 'image', hash: 'h8', visual: 'H', flips: 0, meta: null },
				{ kind: 'image', hash: 'h9', visual: 'I', flips: 0, meta: null },
			],
		},
		match: true,
		reason: 'same_attachment_hash',
		score: 0.3333333333333333,
	},
	{
		name: 'texte identique prioritaire sur les médias',
		a: {
			text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'texte avec fin aléatoire + image différente',
		a: {
			text: 'regardez cette offre incroyable maintenant x8k2j4h1',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'regardez cette offre incroyable maintenant p9w3z7q5',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: true,
		reason: 'random_suffix',
		score: 1,
	},
	{
		name: 'image seule vs texte seul',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: { text: 'bonjour tout le monde' },
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'texte seul vs texte seul identique',
		a: { text: 'bonjour tout le monde' },
		b: { text: 'bonjour tout le monde' },
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'aucun média, textes différents',
		a: { text: 'bonjour tout le monde' },
		b: { text: 'au revoir tout le monde' },
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'image sans hash (métadonnées) identique, texte faible',
		a: {
			text: 'a',
			attachments: [{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'mm' }],
		},
		b: {
			text: 'b',
			attachments: [{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'mm' }],
		},
		match: true,
		reason: 'same_attachments_random_text',
		score: 1,
	},
	{
		name: '2 images méta identiques + même texte',
		a: {
			text: 'x',
			attachments: [
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm1' },
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: 'x',
			attachments: [
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm1' },
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm2' },
			],
		},
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: '2 images méta identiques (signature) sans texte',
		a: {
			text: '',
			attachments: [
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm1' },
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: '',
			attachments: [
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm1' },
				{ kind: 'image', hash: null, visual: null, flips: 0, meta: 'm2' },
			],
		},
		match: true,
		reason: 'same_attachments',
		score: 1,
	},
	{
		name: 'images différentes, un texte vide : rafale média',
		a: {
			text: '',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'mdr',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: true,
		reason: 'image_burst_random_text',
		score: 0.72,
	},
	{
		name: 'liens seuls identiques une fois normalisés + images différentes',
		a: {
			text: 'https://a.com/x',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'https://b.com/y',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
		},
		match: true,
		reason: 'exact_text',
		score: 1,
	},
	{
		name: 'image à distance 29, textes significatifs différents',
		a: {
			text: 'Voici la capture de mon problème de pilote graphique sous Windows 11 depuis la mise à jour',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'Regardez le résultat de mon benchmark après overclocking de ma carte graphique et du processeur',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'A', flips: 29, meta: null }],
		},
		match: false,
		reason: 'different_payload',
		score: 0,
	},
	{
		name: 'image à distance 28, textes significatifs différents',
		a: {
			text: 'Voici la capture de mon problème de pilote graphique sous Windows 11 depuis la mise à jour',
			attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
		},
		b: {
			text: 'Regardez le résultat de mon benchmark après overclocking de ma carte graphique et du processeur',
			attachments: [{ kind: 'image', hash: 'h2', visual: 'A', flips: 28, meta: null }],
		},
		match: true,
		reason: 'similar_image_random_text',
		score: 0.890625,
	},
	{
		name: 'album visuel : 1 image proche sur 2',
		a: {
			text: 'Voici la capture de mon problème de pilote graphique sous Windows 11 depuis la mise à jour',
			attachments: [
				{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: 'm1' },
				{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: 'm2' },
			],
		},
		b: {
			text: 'Regardez le résultat de mon benchmark après overclocking de ma carte graphique et du processeur',
			attachments: [
				{ kind: 'image', hash: 'h3', visual: 'A', flips: 4, meta: 'x1' },
				{ kind: 'image', hash: 'h4', visual: 'C', flips: 0, meta: 'x2' },
			],
		},
		match: true,
		reason: 'similar_image_random_text',
		score: 0.984375,
	},
]

describe('spamPayloadSimilarity (caractérisation du comportement historique)', () => {
	for (const testCase of cases) {
		test(testCase.name, () => {
			const result = spamPayloadSimilarity(
				createSpamPayload(testCase.a),
				createSpamPayload(testCase.b),
			)
			assert.equal(result.match, testCase.match)
			assert.equal(result.reason, testCase.reason)
			assert.ok(Math.abs(result.score - testCase.score) < 1e-9, `score ${result.score}`)
		})
	}
})
