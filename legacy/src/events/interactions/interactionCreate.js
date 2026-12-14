import { ApplicationCommandType, ComponentType, InteractionType, MessageFlags } from 'discord.js'
import {
	checkCommandPermission,
	checkComponentPermission,
	isPrivilegedCommand,
	isProtectedComponent,
} from '../../core/permissions.js'
import { createCorrelationId, logger } from '../../core/logger.js'
import { AuditRepository } from '../../repositories/auditRepository.js'

const reply = async (interaction, content) => {
	if (!interaction.isRepliable()) return
	const payload = { content, flags: MessageFlags.Ephemeral }
	if (interaction.deferred || interaction.replied)
		return interaction.followUp(payload).catch(() => null)
	return interaction.reply(payload).catch(() => null)
}

const executeInteraction = async (interaction, client) => {
	switch (interaction.type) {
		case InteractionType.ApplicationCommand: {
			const permission = checkCommandPermission(interaction)
			if (!permission.allowed) return reply(interaction, permission.reason)
			if (interaction.commandType === ApplicationCommandType.ChatInput) {
				const command = client.commands.get(interaction.commandName)
				if (!command?.interaction)
					return reply(
						interaction,
						`Commande « ${interaction.commandName} » introuvable.`,
					)
				return command.interaction(interaction, client)
			}
			const contextMenu = client.contextmenus.get(interaction.commandName)
			if (!contextMenu?.interaction)
				return reply(interaction, `Menu « ${interaction.commandName} » introuvable.`)
			return contextMenu.interaction(interaction, client)
		}
		case InteractionType.ModalSubmit: {
			const permission = checkComponentPermission(interaction)
			if (!permission.allowed) return reply(interaction, permission.reason)
			const modal =
				client.modals.get(interaction.customId) ||
				client.modals.get(interaction.customId.split(':')[0])
			if (!modal?.interaction)
				return reply(interaction, `Formulaire « ${interaction.customId} » introuvable.`)
			return modal.interaction(interaction, client)
		}
		case InteractionType.MessageComponent: {
			const permission = checkComponentPermission(interaction)
			if (!permission.allowed) return reply(interaction, permission.reason)
			const collection =
				interaction.componentType === ComponentType.Button
					? client.buttons
					: client.selectmenus
			const component =
				collection.get(interaction.customId) ||
				collection.get(interaction.customId.split(':')[0])
			if (!component?.interaction) return
			return component.interaction(interaction, client)
		}
		default:
			return undefined
	}
}

export default async (interaction, client) => {
	const correlationId = createCorrelationId()
	try {
		if (client.runtime?.shuttingDown)
			return reply(
				interaction,
				'Le bot est en cours de redémarrage. Réessaie dans quelques instants.',
			)
		await executeInteraction(interaction, client)

		const privilegedCommand =
			interaction.isCommand?.() && isPrivilegedCommand(interaction.commandName)
		const protectedComponent =
			typeof interaction.customId === 'string' && isProtectedComponent(interaction.customId)
		if (interaction.guildId && (privilegedCommand || protectedComponent)) {
			const audit = new AuditRepository(client.config.db.pools.userbot)
			await audit
				.record({
					guildId: interaction.guildId,
					actorUserId: interaction.user?.id,
					eventType: privilegedCommand
						? 'privileged_command.executed'
						: 'protected_component.executed',
					targetType: privilegedCommand ? 'command' : 'component',
					targetId: privilegedCommand ? interaction.commandName : interaction.customId,
					correlationId,
				})
				.catch((error) => logger.warn({ error, correlationId }, 'Audit event write failed'))
		}
	} catch (error) {
		logger.error(
			{
				error,
				correlationId,
				interactionId: interaction.id,
				command: interaction.commandName,
				userId: interaction.user?.id,
				guildId: interaction.guildId,
			},
			'Interaction failed',
		)
		await reply(interaction, `Une erreur est survenue. Référence : **${correlationId}**`)
	}
}
