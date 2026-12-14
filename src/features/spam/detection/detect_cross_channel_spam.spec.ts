import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { detectCrossChannelSpam } from './detect_cross_channel_spam.ts'
import type { SpamHistoryEntry } from './spam_history_entry.ts'
import { createSpamPayload } from './spam_payload_factory.ts'
import type { PayloadSpec } from './spam_payload_factory.ts'

type StepExpectation = {
	readonly history: readonly string[]
	readonly detection: {
		readonly messageIds: readonly string[]
		readonly channelIds: readonly string[]
		readonly minScore: number
		readonly reasons: readonly string[]
	} | null
}

type HistoryCase = {
	readonly name: string
	readonly messages: readonly {
		readonly channel: string
		readonly at: number
		readonly spec: PayloadSpec
	}[]
	readonly steps: readonly StepExpectation[]
}

// Attendus enregistrés depuis la boucle de handleCrossChannelSpam de l'ancienne implémentation.
const cases: readonly HistoryCase[] = [
	{
		name: '3 messages identiques dans 3 salons',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 10,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c3',
				at: 20,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['exact_text'],
				},
			},
		],
	},
	{
		name: '3 messages identiques dans 2 salons seulement',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 10,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c1',
				at: 20,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{ history: ['m0', 'm1', 'm2'], detection: null },
		],
	},
	{
		name: '2 messages identiques dans 2 salons',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 10,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
		],
	},
	{
		name: 'hors fenêtre de 10 minutes',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 300,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c3',
				at: 700,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{ history: ['m1', 'm2'], detection: null },
		],
	},
	{
		name: 'juste dans la fenêtre (600 s)',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 300,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c3',
				at: 600,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['exact_text'],
				},
			},
		],
	},
	{
		name: 'conversation normale dans 3 salons',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Salut, quelqu'un peut m'aider avec mon PC qui plante au démarrage depuis hier soir ?",
				},
			},
			{
				channel: 'c2',
				at: 10,
				spec: {
					text: 'Quelle carte graphique me conseillez-vous pour un budget de 300 euros maximum pour jouer ?',
				},
			},
			{
				channel: 'c3',
				at: 20,
				spec: {
					text: 'Merci pour vos réponses, je vais tester ça ce soir et je vous tiens au courant des résultats',
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{ history: ['m0', 'm1', 'm2'], detection: null },
		],
	},
	{
		name: 'spam avec fin aléatoire dans 3 salons',
		messages: [
			{ channel: 'c1', at: 0, spec: { text: 'Free nitro gift click now x8k2j4h1' } },
			{ channel: 'c2', at: 10, spec: { text: 'Free nitro gift click now p9w3z7q5' } },
			{ channel: 'c3', at: 20, spec: { text: 'Free nitro gift click now m4n5b6v7' } },
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['random_suffix', 'exact_text'],
				},
			},
		],
	},
	{
		name: 'spam image identique 3 salons',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: '',
					attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
				},
			},
			{
				channel: 'c2',
				at: 10,
				spec: {
					text: 'coucou',
					attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
				},
			},
			{
				channel: 'c3',
				at: 20,
				spec: {
					text: 'hey',
					attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['same_attachments', 'same_attachments_random_text', 'exact_text'],
				},
			},
		],
	},
	{
		name: "rafale d'images différentes, texte faible",
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: 'lol',
					attachments: [{ kind: 'image', hash: 'h1', visual: 'A', flips: 0, meta: null }],
				},
			},
			{
				channel: 'c2',
				at: 10,
				spec: {
					text: 'mdr',
					attachments: [{ kind: 'image', hash: 'h2', visual: 'B', flips: 0, meta: null }],
				},
			},
			{
				channel: 'c3',
				at: 20,
				spec: {
					text: 'ptdr',
					attachments: [{ kind: 'image', hash: 'h3', visual: 'C', flips: 0, meta: null }],
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 0.72,
					reasons: ['image_burst_random_text', 'exact_text'],
				},
			},
		],
	},
	{
		name: 'spam puis message normal puis spam',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 5,
				spec: {
					text: "Bonjour, quelqu'un a une idée pour mon problème de pilote audio sous Linux ?",
				},
			},
			{
				channel: 'c3',
				at: 10,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c4',
				at: 15,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{ history: ['m0', 'm1', 'm2'], detection: null },
			{
				history: ['m1'],
				detection: {
					messageIds: ['m0', 'm2', 'm3'],
					channelIds: ['c1', 'c3', 'c4'],
					minScore: 1,
					reasons: ['exact_text'],
				},
			},
		],
	},
	{
		name: '4 salons : détection au 3e message, puis reset',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 5,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c3',
				at: 10,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c4',
				at: 15,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['exact_text'],
				},
			},
			{ history: ['m3'], detection: null },
		],
	},
	{
		name: '6 messages dans 3 salons',
		messages: [
			{
				channel: 'c1',
				at: 0,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 1,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c3',
				at: 2,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c1',
				at: 3,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c2',
				at: 4,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
			{
				channel: 'c3',
				at: 5,
				spec: {
					text: "Rejoignez notre serveur pour gagner de l'argent facilement chaque jour sans aucun effort",
				},
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m0', 'm1', 'm2'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['exact_text'],
				},
			},
			{ history: ['m3'], detection: null },
			{ history: ['m3', 'm4'], detection: null },
			{
				history: [],
				detection: {
					messageIds: ['m3', 'm4', 'm5'],
					channelIds: ['c1', 'c2', 'c3'],
					minScore: 1,
					reasons: ['exact_text'],
				},
			},
		],
	},
	{
		name: "plus de 25 messages (limite d'historique)",
		messages: [
			{
				channel: 'c0',
				at: 0,
				spec: { text: 'message numéro 0 totalement différent des autres ' },
			},
			{
				channel: 'c1',
				at: 1,
				spec: { text: 'message numéro 1 totalement différent des autres a' },
			},
			{
				channel: 'c0',
				at: 2,
				spec: { text: 'message numéro 2 totalement différent des autres ab' },
			},
			{
				channel: 'c1',
				at: 3,
				spec: { text: 'message numéro 3 totalement différent des autres abc' },
			},
			{
				channel: 'c0',
				at: 4,
				spec: { text: 'message numéro 4 totalement différent des autres abcd' },
			},
			{
				channel: 'c1',
				at: 5,
				spec: { text: 'message numéro 5 totalement différent des autres abcde' },
			},
			{
				channel: 'c0',
				at: 6,
				spec: { text: 'message numéro 6 totalement différent des autres abcdef' },
			},
			{
				channel: 'c1',
				at: 7,
				spec: { text: 'message numéro 7 totalement différent des autres abcdefg' },
			},
			{
				channel: 'c0',
				at: 8,
				spec: { text: 'message numéro 8 totalement différent des autres abcdefgh' },
			},
			{
				channel: 'c1',
				at: 9,
				spec: { text: 'message numéro 9 totalement différent des autres abcdefghi' },
			},
			{
				channel: 'c0',
				at: 10,
				spec: { text: 'message numéro 10 totalement différent des autres ' },
			},
			{
				channel: 'c1',
				at: 11,
				spec: { text: 'message numéro 11 totalement différent des autres a' },
			},
			{
				channel: 'c0',
				at: 12,
				spec: { text: 'message numéro 12 totalement différent des autres ab' },
			},
			{
				channel: 'c1',
				at: 13,
				spec: { text: 'message numéro 13 totalement différent des autres abc' },
			},
			{
				channel: 'c0',
				at: 14,
				spec: { text: 'message numéro 14 totalement différent des autres abcd' },
			},
			{
				channel: 'c1',
				at: 15,
				spec: { text: 'message numéro 15 totalement différent des autres abcde' },
			},
			{
				channel: 'c0',
				at: 16,
				spec: { text: 'message numéro 16 totalement différent des autres abcdef' },
			},
			{
				channel: 'c1',
				at: 17,
				spec: { text: 'message numéro 17 totalement différent des autres abcdefg' },
			},
			{
				channel: 'c0',
				at: 18,
				spec: { text: 'message numéro 18 totalement différent des autres abcdefgh' },
			},
			{
				channel: 'c1',
				at: 19,
				spec: { text: 'message numéro 19 totalement différent des autres abcdefghi' },
			},
			{
				channel: 'c0',
				at: 20,
				spec: { text: 'message numéro 20 totalement différent des autres ' },
			},
			{
				channel: 'c1',
				at: 21,
				spec: { text: 'message numéro 21 totalement différent des autres a' },
			},
			{
				channel: 'c0',
				at: 22,
				spec: { text: 'message numéro 22 totalement différent des autres ab' },
			},
			{
				channel: 'c1',
				at: 23,
				spec: { text: 'message numéro 23 totalement différent des autres abc' },
			},
			{
				channel: 'c0',
				at: 24,
				spec: { text: 'message numéro 24 totalement différent des autres abcd' },
			},
			{
				channel: 'c1',
				at: 25,
				spec: { text: 'message numéro 25 totalement différent des autres abcde' },
			},
			{
				channel: 'c0',
				at: 26,
				spec: { text: 'message numéro 26 totalement différent des autres abcdef' },
			},
			{
				channel: 'c1',
				at: 27,
				spec: { text: 'message numéro 27 totalement différent des autres abcdefg' },
			},
			{
				channel: 'c0',
				at: 28,
				spec: { text: 'message numéro 28 totalement différent des autres abcdefgh' },
			},
			{
				channel: 'c1',
				at: 29,
				spec: { text: 'message numéro 29 totalement différent des autres abcdefghi' },
			},
		],
		steps: [
			{ history: ['m0'], detection: null },
			{ history: ['m0', 'm1'], detection: null },
			{ history: ['m0', 'm1', 'm2'], detection: null },
			{ history: ['m0', 'm1', 'm2', 'm3'], detection: null },
			{ history: ['m0', 'm1', 'm2', 'm3', 'm4'], detection: null },
			{ history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5'], detection: null },
			{ history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6'], detection: null },
			{ history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7'], detection: null },
			{ history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8'], detection: null },
			{
				history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9'],
				detection: null,
			},
			{
				history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10'],
				detection: null,
			},
			{
				history: ['m0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'm8', 'm9', 'm10', 'm11'],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
				],
				detection: null,
			},
			{
				history: [
					'm0',
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
					'm24',
				],
				detection: null,
			},
			{
				history: [
					'm1',
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
					'm24',
					'm25',
				],
				detection: null,
			},
			{
				history: [
					'm2',
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
					'm24',
					'm25',
					'm26',
				],
				detection: null,
			},
			{
				history: [
					'm3',
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
					'm24',
					'm25',
					'm26',
					'm27',
				],
				detection: null,
			},
			{
				history: [
					'm4',
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
					'm24',
					'm25',
					'm26',
					'm27',
					'm28',
				],
				detection: null,
			},
			{
				history: [
					'm5',
					'm6',
					'm7',
					'm8',
					'm9',
					'm10',
					'm11',
					'm12',
					'm13',
					'm14',
					'm15',
					'm16',
					'm17',
					'm18',
					'm19',
					'm20',
					'm21',
					'm22',
					'm23',
					'm24',
					'm25',
					'm26',
					'm27',
					'm28',
					'm29',
				],
				detection: null,
			},
		],
	},
]

const BASE_TIMESTAMP = 1_000_000

describe('detectCrossChannelSpam (caractérisation du comportement historique)', () => {
	for (const testCase of cases) {
		test(testCase.name, () => {
			let history: readonly SpamHistoryEntry[] = []
			for (const [index, message] of testCase.messages.entries()) {
				const outcome = detectCrossChannelSpam(history, {
					messageId: `m${index}`,
					channelId: message.channel,
					createdTimestamp: BASE_TIMESTAMP + message.at * 1000,
					payload: createSpamPayload(message.spec),
				})
				history = outcome.history
				const expected = testCase.steps[index]
				assert.ok(expected, 'étape attendue manquante')
				assert.deepEqual(
					outcome.history.map((entry) => entry.messageId),
					expected.history,
				)
				assert.equal(outcome.detection === null, expected.detection === null)
				if (outcome.detection && expected.detection) {
					assert.deepEqual(
						outcome.detection.entries.map((entry) => entry.messageId),
						expected.detection.messageIds,
					)
					assert.deepEqual(outcome.detection.channelIds, expected.detection.channelIds)
					assert.deepEqual(outcome.detection.reasons, expected.detection.reasons)
					assert.ok(
						Math.abs(outcome.detection.minScore - expected.detection.minScore) < 1e-9,
					)
				}
			}
		})
	}
})
