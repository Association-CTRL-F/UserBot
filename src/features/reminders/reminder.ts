import type {
	ReminderDeliveryType,
	ReminderStatus,
} from '../../core/database/tables/reminders_table.ts'

export type Reminder = {
	readonly id: string
	readonly guildId: string
	readonly userId: string
	readonly channelId: string | null
	readonly content: string
	readonly dueAt: Date
	readonly deliveryType: ReminderDeliveryType
	readonly recurrenceSeconds: number | null
	readonly status: ReminderStatus
	readonly attempts: number
	readonly lastError: string | null
}
