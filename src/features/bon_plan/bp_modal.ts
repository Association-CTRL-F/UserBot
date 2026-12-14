import { ChannelType, EmbedBuilder, PermissionFlagsBits } from 'discord.js'
import { defineModal } from '../../app/interactions/define_modal.ts'
import { MissingConfigurationError } from '../../shared/missing_configuration_error.ts'
import { parseHttpUrl } from '../../shared/parse_http_url.ts'
import { resolveSendableChannel } from '../../shared/resolve_sendable_channel.ts'
import { BonPlanInputError } from './bon_plan_input_error.ts'
import { BonPlanSendError } from './bon_plan_send_error.ts'
import { BP_MODAL_ID } from './bp_modal_id.ts'

const PROPOSED_COLOR = 0x1abc9c

export const bpModal = defineModal({
	kind: 'modal',
	prefix: BP_MODAL_ID,
	aliases: [],
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, _args, context) => {
		const title = interaction.fields.getTextInputValue('bp-titre').trim()
		const description = interaction.fields.getTextInputValue('bp-description').trim()
		const link = parseHttpUrl(interaction.fields.getTextInputValue('bp-lien').trim())
		if (title === '' || description === '') {
			throw new BonPlanInputError('Le titre et la description ne peuvent pas être vides 😕')
		}
		if (link === null) {
			throw new BonPlanInputError('Le lien doit être une adresse http(s) valide 😕')
		}
		const channel = resolveSendableChannel(
			interaction.guild,
			context.config.current.guild.channels.BP_CHANNEL_ID,
		)
		if (channel === null) {
			throw new MissingConfigurationError('Impossible de trouver le salon des bons plans 😕')
		}

		await interaction.deferReply()
		try {
			const posted = await channel.send({
				embeds: [
					new EmbedBuilder()
						.setColor(PROPOSED_COLOR)
						.setTitle(title)
						.setURL(link.href)
						.setDescription(description)
						.setFooter({
							iconURL: interaction.user.displayAvatarURL(),
							text: `Bon-plan proposé par ${interaction.user.tag}`,
						}),
				],
			})
			// Crosspost uniquement dans un salon d'annonces ; un échec n'invalide pas le bon-plan.
			if (channel.type === ChannelType.GuildAnnouncement) {
				await posted.crosspost().catch(() => null)
			}
		} catch (error) {
			context.logger.error({ error }, "Échec de l'envoi d'un bon-plan")
			await interaction.deleteReply().catch(() => null)
			throw new BonPlanSendError("Une erreur est survenue lors de l'envoi du bon-plan 😕")
		}
		await interaction.editReply({ content: 'Le bon-plan a bien été envoyé ! 👌' })
	},
})
