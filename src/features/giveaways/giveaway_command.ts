import { ChannelType, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js'
import type { SlashCommandSubcommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { giveawayCancel } from './giveaway_cancel.ts'
import { giveawayCreate } from './giveaway_create.ts'
import { giveawayDel } from './giveaway_del.ts'
import { giveawayEdit } from './giveaway_edit.ts'
import { giveawayEnd } from './giveaway_end.ts'
import { giveawayReroll } from './giveaway_reroll.ts'
import { giveawayStart } from './giveaway_start.ts'
import { giveawayView } from './giveaway_view.ts'

function withId(sub: SlashCommandSubcommandBuilder): SlashCommandSubcommandBuilder {
	return sub.addIntegerOption((option) =>
		option.setName('id').setDescription('ID').setMinValue(1).setRequired(true),
	)
}

function withDraftOptions(sub: SlashCommandSubcommandBuilder): SlashCommandSubcommandBuilder {
	return sub
		.addStringOption((option) =>
			option.setName('prix').setDescription('Prix').setMaxLength(255).setRequired(true),
		)
		.addIntegerOption((option) =>
			option
				.setName('gagnants')
				.setDescription('Nombre de gagnants')
				.setMinValue(1)
				.setMaxValue(25)
				.setRequired(true),
		)
		.addStringOption((option) =>
			option.setName('durée').setDescription('Durée : 30m, 2h, 1d12h…').setRequired(true),
		)
		.addChannelOption((option) =>
			option
				.setName('salon')
				.setDescription('Salon du giveaway')
				.addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
				.setRequired(true),
		)
}

export const giveawayCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('giveaway')
		.setDescription('Gère les giveaways durables')
		.addSubcommand((sub) => sub.setName('view').setDescription('Liste les giveaways'))
		.addSubcommand((sub) =>
			withDraftOptions(sub.setName('create').setDescription('Crée un brouillon')),
		)
		.addSubcommand((sub) =>
			withDraftOptions(withId(sub.setName('edit').setDescription('Modifie un brouillon'))),
		)
		.addSubcommand((sub) => withId(sub.setName('del').setDescription('Supprime un brouillon')))
		.addSubcommand((sub) => withId(sub.setName('start').setDescription('Lance un giveaway')))
		.addSubcommand((sub) =>
			withId(sub.setName('end').setDescription('Termine immédiatement un giveaway')),
		)
		.addSubcommand((sub) => withId(sub.setName('cancel').setDescription('Annule un giveaway')))
		.addSubcommand((sub) =>
			withId(
				sub
					.setName('reroll')
					.setDescription(
						'Effectue un nouveau tirage sans reprendre les gagnants précédents',
					),
			),
		),
	permission: PermissionFlagsBits.ManageGuild,
	execute: async (interaction, context) => {
		switch (interaction.options.getSubcommand()) {
			case 'view':
				return giveawayView(interaction, context)
			case 'create':
				return giveawayCreate(interaction, context)
			case 'edit':
				return giveawayEdit(interaction, context)
			case 'del':
				return giveawayDel(interaction, context)
			case 'start':
				return giveawayStart(interaction, context)
			case 'end':
				return giveawayEnd(interaction, context)
			case 'cancel':
				return giveawayCancel(interaction, context)
			case 'reroll':
				return giveawayReroll(interaction, context)
		}
	},
})
