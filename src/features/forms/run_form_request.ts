import { DiscordAPIError, RESTJSONErrorCodes } from 'discord.js'
import type { CommandInteraction, User } from 'discord.js'
import type { AppContext } from '../../app/app_context.ts'
import { fetchMemberOrNull } from '../../shared/fetch_member_or_null.ts'
import { runDeferredCommand } from '../moderation/run_deferred_command.ts'
import { splitMessageText } from '../templates/split_message_text.ts'
import { TemplateNotFoundError } from '../templates/template_not_found_error.ts'
import { TemplateRepository } from '../templates/template_repository.ts'
import { buildFormIntroEmbed } from './build_form_intro_embed.ts'
import { buildFormReplyText } from './build_form_reply_text.ts'
import { FormCooldownError } from './form_cooldown_error.ts'
import { FormDmBlockedError } from './form_dm_blocked_error.ts'
import { FormMemberNotFoundError } from './form_member_not_found_error.ts'
import { formRequestCooldowns } from './form_request_cooldowns.ts'
import type { FormRequestSpec } from './form_request_spec.ts'

const COOLDOWN_MS = 60_000

type FormRequest = {
	readonly interaction: CommandInteraction<'cached'>
	readonly context: AppContext
	readonly spec: FormRequestSpec
	readonly targetUser: User
}

/** Envoie en message privé le formulaire du modèle `spec` au membre ciblé, puis répond publiquement. */
export async function runFormRequest(request: Readonly<FormRequest>): Promise<void> {
	const { interaction, context, spec, targetUser } = request
	await runDeferredCommand(interaction, { ephemeral: false }, async () => {
		const member = await fetchMemberOrNull(interaction.guild, targetUser.id)
		if (member === null) {
			throw new FormMemberNotFoundError(
				"Je n'ai pas trouvé cet utilisateur, vérifie la mention ou l'ID 😕",
			)
		}
		const isSelf = member.id === interaction.user.id
		const cooldownKey = `${spec.name}:${member.id}`
		if (formRequestCooldowns.has(cooldownKey)) {
			throw new FormCooldownError(
				isSelf
					? "Merci de patienter quelques instants avant d'effectuer à nouveau la commande 😕"
					: "Merci de patienter quelques instants avant d'envoyer un nouveau formulaire à cette personne 😕",
			)
		}

		const templates = new TemplateRepository(context.db.userbot)
		const [form, description] = await Promise.all([
			templates.get(interaction.guildId, spec.templateKey),
			templates.get(interaction.guildId, spec.descriptionKey),
		])
		if (form === null || form.content.trim() === '') {
			throw new TemplateNotFoundError(spec.missingTemplateText)
		}
		const channelId = context.config.current.guild.channels[spec.channelKey]
		const channel =
			channelId === null ? undefined : interaction.guild.channels.cache.get(channelId)

		formRequestCooldowns.add(cooldownKey, COOLDOWN_MS)
		try {
			await member.send({
				embeds: [
					buildFormIntroEmbed({
						guild: interaction.guild,
						title: spec.embedTitle,
						channelMention: channel?.toString() ?? null,
						description: description?.content ?? '',
					}),
				],
			})
			for (const chunk of splitMessageText(form.content)) {
				await member.send({ content: chunk, allowedMentions: { parse: [] } })
			}
		} catch (error) {
			formRequestCooldowns.delete(cooldownKey)
			if (
				error instanceof DiscordAPIError &&
				error.code === RESTJSONErrorCodes.CannotSendMessagesToThisUser
			) {
				throw new FormDmBlockedError(
					isSelf
						? "Je n'ai pas réussi à envoyer le message privé, tu m'as sûrement bloqué / désactivé tes messages provenant du serveur 😬"
						: "Je n'ai pas réussi à envoyer le DM, l'utilisateur mentionné m'a sûrement bloqué / désactivé les messages provenant du serveur 😬",
				)
			}
			throw error
		}

		await interaction.editReply({
			content: buildFormReplyText({
				isSelf,
				memberMention: member.toString(),
				channelMention: channel?.toString() ?? null,
			}),
			allowedMentions: { users: [member.id] },
		})
	})
}
