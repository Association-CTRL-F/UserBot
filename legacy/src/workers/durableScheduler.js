import { EmbedBuilder } from 'discord.js'
import { logger } from '../core/logger.js'
import { ReminderRepository } from '../repositories/reminderRepository.js'
import { MuteRepository } from '../repositories/muteRepository.js'
import { GiveawayRepository } from '../repositories/giveawayRepository.js'
import { drawGiveaway } from '../services/giveawayService.js'

export class DurableScheduler {
	constructor(client, { intervalMs = 10_000 } = {}) {
		this.client = client
		this.intervalMs = intervalMs
		this.timer = null
		this.runningTick = false
		this.isRunning = false
		this.lastMaintenanceAt = 0
		const pool = client.config.db.pools.userbot
		this.reminders = new ReminderRepository(pool)
		this.mutes = new MuteRepository(pool)
		this.giveaways = new GiveawayRepository(pool)
	}

	start() {
		if (this.timer) return
		this.isRunning = true
		this.timer = setInterval(
			() => this.tick().catch((error) => logger.error({ error }, 'Scheduler tick failed')),
			this.intervalMs,
		)
		this.timer.unref?.()
		void this.tick()
	}

	async stop() {
		this.isRunning = false
		if (this.timer) clearInterval(this.timer)
		this.timer = null
		while (this.runningTick) await new Promise((resolve) => setTimeout(resolve, 25))
	}

	async tick() {
		if (this.runningTick || !this.isRunning) return
		this.runningTick = true
		try {
			await this.processReminders()
			await this.processMutes()
			await this.processGiveaways()
			await this.processMaintenance()
		} finally {
			this.runningTick = false
		}
	}

	async processReminders() {
		for (const reminder of await this.reminders.claimDue()) {
			try {
				if (reminder.delivery_type === 'dm') {
					const user = await this.client.users.fetch(reminder.user_id)
					await user.send({
						embeds: [
							new EmbedBuilder()
								.setColor('#C27C0E')
								.setTitle('Rappel')
								.setDescription(reminder.content),
						],
					})
				} else {
					const channel = await this.client.channels.fetch(reminder.channel_id)
					if (!channel?.isTextBased()) throw new Error('Salon de rappel inaccessible')
					await channel.send({
						content: `Rappel pour <@${reminder.user_id}> : ${reminder.content}`,
					})
				}
				await this.reminders.markSent(reminder.id, reminder.recurrence_seconds)
			} catch (error) {
				await this.reminders.markFailed(
					reminder.id,
					error,
					Number(reminder.attempts || 0) + 1,
				)
				logger.warn({ error, reminderId: reminder.id }, 'Reminder delivery failed')
			}
		}
	}

	async processMutes() {
		const mutedRoleId = this.client.config.guild.roles.MUTED_ROLE_ID
		if (!mutedRoleId) return
		for (const mute of await this.mutes.claimExpired()) {
			try {
				const guild = await this.client.guilds.fetch(mute.guild_id)
				const member = await guild.members.fetch(mute.user_id).catch(() => null)
				if (member?.roles.cache.has(mutedRoleId))
					await member.roles.remove(mutedRoleId, 'Fin automatique du mute')
				await this.mutes.markExpired(mute.id)
			} catch (error) {
				await this.mutes.restoreActive(mute.id, error)
				logger.warn({ error, muteId: mute.id }, 'Mute expiration failed')
			}
		}
	}

	async processGiveaways() {
		for (const giveaway of await this.giveaways.claimDue()) {
			try {
				const result = await drawGiveaway({ client: this.client, giveaway })
				await this.giveaways.finish(giveaway.id, result.winners, result.excludedUserIds)
			} catch (error) {
				await this.giveaways.fail(giveaway.id, error)
				logger.error({ error, giveawayId: giveaway.id }, 'Giveaway drawing failed')
			}
		}
	}
	async processMaintenance() {
		const now = Date.now()
		if (now - this.lastMaintenanceAt < 24 * 60 * 60 * 1000) return

		const pool = this.client.config.db.pools.userbot
		const auditDays = Math.max(1, Number(process.env.AUDIT_RETENTION_DAYS || 180))
		const taskDays = Math.max(1, Number(process.env.TASK_HISTORY_RETENTION_DAYS || 90))
		await Promise.all([
			pool.execute(
				`DELETE FROM audit_events WHERE created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)`,
				[auditDays],
			),
			pool.execute(
				`DELETE FROM reminders
				 WHERE status IN ('sent', 'cancelled', 'dead')
				   AND updated_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)`,
				[taskDays],
			),
			pool.execute(
				`DELETE FROM spam_reports
				 WHERE status <> 'pending'
				   AND created_at < DATE_SUB(UTC_TIMESTAMP(3), INTERVAL ? DAY)`,
				[taskDays],
			),
		])
		this.lastMaintenanceAt = now
		logger.info({ auditDays, taskDays }, 'Database retention maintenance completed')
	}
}
