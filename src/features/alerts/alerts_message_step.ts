import { PermissionFlagsBits } from 'discord.js'
import { TtlMap } from '../../core/cache/ttl_map.ts'
import type { MessageStep } from '../messages/message_step.ts'
import { AlertRepository } from './alert_repository.ts'
import type { Alert } from './alert_repository.ts'
import { buildAlertDm } from './build_alert_dm.ts'
import { matchAlerts } from './match_alerts.ts'

const ALERTS_CACHE_TTL_MS = 60_000

/** Prévient par message privé les membres dont une alerte correspond au message (un MP par membre). */
export function createAlertsMessageStep(): MessageStep {
	const alertsByGuild = new TtlMap<string, readonly Alert[]>({ maxSize: 100 })
	/** Alertes en délai d'attente, par identifiant d'alerte. */
	const alertCooldowns = new TtlMap<string, true>({ maxSize: 50_000 })

	return {
		name: 'alerts',
		run: async (message, context) => {
			if (message.content === '') {
				return 'continue'
			}
			let alerts = alertsByGuild.get(message.guildId)
			if (alerts === undefined) {
				try {
					alerts = await new AlertRepository(context.db.userbot).listActive(
						message.guildId,
					)
				} catch (error) {
					context.logger.error({ error }, 'Chargement des alertes impossible')
					return 'continue'
				}
				alertsByGuild.set(message.guildId, alerts, ALERTS_CACHE_TTL_MS)
			}

			const alertsByUser = new Map<string, Alert[]>()
			for (const alert of matchAlerts(message.content, alerts)) {
				if (alert.userId === message.author.id || alertCooldowns.has(alert.id)) {
					continue
				}
				alertsByUser.set(alert.userId, [...(alertsByUser.get(alert.userId) ?? []), alert])
			}

			for (const [userId, userAlerts] of alertsByUser) {
				const member = await message.guild.members.fetch(userId).catch(() => null)
				if (!member?.permissionsIn(message.channel).has(PermissionFlagsBits.ViewChannel)) {
					continue
				}
				for (const alert of userAlerts) {
					if (alert.cooldownSeconds > 0) {
						alertCooldowns.set(alert.id, true, alert.cooldownSeconds * 1000)
					}
				}
				try {
					await member.send(buildAlertDm(message, userAlerts))
				} catch (error) {
					// MP fermés ou bot bloqué : situation normale, pas une erreur.
					context.logger.debug(
						{ error, userId },
						"Envoi d'une alerte en message privé impossible",
					)
				}
			}
			return 'continue'
		},
	}
}
