import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { Reminder } from './reminder.ts'
import { formatReminderField } from './format_reminder_field.ts'

function makeReminder(overrides: Partial<Reminder> = {}): Reminder {
	return {
		id: '12',
		guildId: 'g',
		userId: 'u',
		channelId: 'c',
		content: 'Sortir le linge',
		dueAt: new Date('2024-01-01T00:00:00.000Z'),
		deliveryType: 'dm',
		recurrenceSeconds: null,
		status: 'pending',
		attempts: 0,
		lastError: null,
		...overrides,
	}
}

describe('formatReminderField', () => {
	test('affiche le contenu, l’échéance et le statut', () => {
		const field = formatReminderField(makeReminder())
		assert.equal(field.name, 'Rappel #12 — en attente')
		assert.equal(field.value, 'Sortir le linge\nÉchéance : <t:1704067200>')
	})

	test('affiche la répétition de façon lisible', () => {
		const field = formatReminderField(makeReminder({ recurrenceSeconds: 5400 }))
		assert.match(field.value, /Répétition : toutes les 1 h 30 min/)
	})

	test('affiche les rappels abandonnés avec leur dernière erreur tronquée', () => {
		const field = formatReminderField(
			makeReminder({ status: 'dead', lastError: 'x'.repeat(300) }),
		)
		assert.equal(field.name, 'Rappel #12 — abandonné après plusieurs échecs')
		assert.match(field.value, new RegExp(`Dernière erreur : x{200}$`))
	})
})
