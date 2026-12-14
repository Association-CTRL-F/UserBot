import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js'
import { TtlMap } from '../../core/cache/ttl_map.ts'
import type { MessageStep } from '../messages/message_step.ts'
import { CustomCommandRepository } from './custom_command_repository.ts'
import type { CustomCommand } from './custom_command_repository.ts'
import { parsePrefixedCommand } from './parse_prefixed_command.ts'

const COOLDOWN_MS = 4_000
const ERROR_REPLY = 'Il y a eu une erreur en exécutant la commande 😬'

function buildLinkRow(command: Readonly<CustomCommand>): ActionRowBuilder<ButtonBuilder>[] {
	if (command.buttonLabel === null || command.buttonUrl === null) {
		return []
	}
	const button = new ButtonBuilder()
		.setLabel(command.buttonLabel)
		.setURL(command.buttonUrl)
		.setStyle(ButtonStyle.Link)
	return [new ActionRowBuilder<ButtonBuilder>().addComponents(button)]
}

/** Exécute les commandes personnalisées (`<préfixe>nom`) stockées en base, avec un délai par utilisateur. */
export function createCustomCommandMessageStep(): MessageStep {
	/** Heure du dernier usage, par couple commande/utilisateur. */
	const lastUses = new TtlMap<string, number>({ maxSize: 5_000 })

	return {
		name: 'customCommand',
		run: async (message, context) => {
			const parsed = parsePrefixedCommand(
				message.content,
				context.config.current.guild.COMMANDS_PREFIX,
			)
			if (parsed === null) {
				return 'continue'
			}
			let command: CustomCommand | null
			try {
				command = await new CustomCommandRepository(context.db.userbot).findByTrigger(
					message.guildId,
					parsed.name,
				)
			} catch (error) {
				context.logger.error(
					{ error, command: parsed.name },
					'Lecture de la commande impossible',
				)
				await message.reply(ERROR_REPLY)
				return 'stop'
			}
			if (!command?.isActive) {
				return 'continue'
			}

			const cooldownKey = `${command.id}:${message.author.id}`
			const now = Date.now()
			const lastUse = lastUses.get(cooldownKey)
			if (lastUse !== undefined) {
				const secondsLeft = ((lastUse + COOLDOWN_MS - now) / 1000).toFixed(1)
				const feedback = await message.reply(
					`Merci d'attendre ${secondsLeft} seconde(s) de plus avant de réutiliser la commande **${command.name}** 😬`,
				)
				context.caches.botDeletedMessageIds.add(feedback.id)
				return 'stop'
			}
			lastUses.set(cooldownKey, now, COOLDOWN_MS)

			try {
				await message.channel.send({
					content: command.content,
					components: buildLinkRow(command),
					// Le contenu vient de la base : pas de ping @everyone ni de rôle.
					allowedMentions: { parse: ['users'] },
				})
			} catch (error) {
				context.logger.error(
					{ error, command: command.name },
					'Exécution de la commande impossible',
				)
				await message.reply(ERROR_REPLY)
				return 'stop'
			}
			try {
				await new CustomCommandRepository(context.db.userbot).incrementUseCount(command.id)
			} catch (error) {
				context.logger.warn(
					{ error, command: command.name },
					"Compteur d'usage non mis à jour",
				)
			}
			return 'stop'
		},
	}
}
