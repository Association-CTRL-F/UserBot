import { randomUUID } from 'node:crypto'
import { SpanStatusCode, trace } from '@opentelemetry/api'
import type { Interaction } from 'discord.js'
import { UserError } from '../../core/errors/user_error.ts'
import type { AppContext } from '../app_context.ts'
import { auditInteraction } from './audit_interaction.ts'
import { isGatedByDiscord } from './is_gated_by_discord.ts'
import { replyEphemeral } from './reply_ephemeral.ts'
import { resolveInteractionTarget } from './resolve_interaction_target.ts'

async function safeReply(
	interaction: Interaction,
	content: string,
	context: AppContext,
): Promise<void> {
	try {
		await replyEphemeral(interaction, content)
	} catch (error) {
		context.logger.warn(
			{ error, interactionId: interaction.id },
			'Réponse à l’interaction impossible',
		)
	}
}

export async function routeInteraction(
	interaction: Interaction,
	context: AppContext,
): Promise<void> {
	if (context.runtime.shuttingDown) {
		await safeReply(interaction, 'Le bot redémarre, réessaie dans quelques instants.', context)
		return
	}
	if (
		!interaction.inCachedGuild() ||
		interaction.guildId !== context.config.current.guild.GUILD_ID
	) {
		await safeReply(interaction, "Cette action n'est disponible que sur le serveur.", context)
		return
	}

	const target = resolveInteractionTarget(interaction, context.handlers)
	if (target.status === 'ignored') {
		return
	}
	if (target.status === 'unknown') {
		await safeReply(interaction, 'Action introuvable.', context)
		return
	}

	const correlationId = randomUUID().slice(0, 8)
	// Trace ouverte par l'évènement interactionCreate : nommée d'après la commande ou le composant,
	// avec la référence montrée à l'utilisateur en cas d'erreur.
	const span = trace.getActiveSpan()
	const subcommand = interaction.isChatInputCommand()
		? interaction.options.getSubcommand(false)
		: null
	span?.updateName(
		[target.targetType, target.targetId, subcommand].filter((part) => part !== null).join(' '),
	)
	span?.setAttributes({
		'userbot.interaction.target_type': target.targetType,
		'userbot.interaction.target_id': target.targetId,
		'userbot.correlation_id': correlationId,
		...(subcommand === null ? {} : { 'discord.command.subcommand': subcommand }),
	})
	// L'autocomplétion n'est pas auditée : elle se déclenche à chaque frappe.
	const privileged = target.permission !== null && !interaction.isAutocomplete()
	const audit = async (outcome: 'executed' | 'failed' | 'denied'): Promise<void> => {
		span?.setAttribute('userbot.interaction.outcome', outcome)
		if (privileged) {
			await auditInteraction({ interaction, target, outcome, correlationId, context })
		}
	}

	if (
		target.permission !== null &&
		!isGatedByDiscord(interaction) &&
		!interaction.memberPermissions.has(target.permission)
	) {
		await safeReply(interaction, "Tu n'as pas la permission d'utiliser cette action.", context)
		await audit('denied')
		return
	}

	try {
		await target.run(context)
		await audit('executed')
	} catch (error) {
		if (error instanceof UserError) {
			await safeReply(interaction, error.message, context)
		} else {
			span?.recordException(error instanceof Error ? error : String(error))
			span?.setStatus({ code: SpanStatusCode.ERROR })
			context.logger.error(
				{ error, correlationId, handler: target.targetId, targetType: target.targetType },
				"Échec du traitement d'une interaction",
			)
			await safeReply(
				interaction,
				`Une erreur est survenue (réf. \`${correlationId}\`).`,
				context,
			)
		}
		await audit('failed')
	}
}
