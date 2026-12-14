import { AttachmentBuilder, SlashCommandBuilder } from 'discord.js'
import { defineSlashCommand } from '../../app/interactions/slash_command.ts'
import { buildShifumiEmbed } from './build_shifumi_embed.ts'
import { runShifumiRound } from './run_shifumi_round.ts'

const IMAGE_PATH = 'config/commands/shifumi/shifumi.png'
const INVITATION_IDLE_MS = 12 * 60 * 60 * 1000

export const shifumiCommand = defineSlashCommand({
	kind: 'slash',
	data: new SlashCommandBuilder()
		.setName('shifumi')
		.setDescription('Shifumi! (pierre, feuille, ciseau)'),
	permission: null,
	execute: async (interaction, context) => {
		await interaction.deferReply()
		// Le fichier est construit une seule fois pour toutes les étapes de la partie.
		const file = new AttachmentBuilder(IMAGE_PATH, { name: 'shifumi.png' })
		const challenger = interaction.user

		const invitation = await interaction.editReply({
			embeds: [
				buildShifumiEmbed(
					`Qui veut jouer avec ${challenger.toString()} ?\n\nCliquez sur 👋`,
				),
			],
			files: [file],
		})
		const reaction = await invitation.react('👋')
		const reactions = await invitation.awaitReactions({
			filter: (candidate, user) =>
				candidate.emoji.name === '👋' && !user.bot && user.id !== challenger.id,
			max: 1,
			maxUsers: 1,
			idle: INVITATION_IDLE_MS,
		})
		// Après 12 h le jeton de l'interaction (15 min) a expiré : on n'utilise plus que `invitation`.
		// Retirer la réaction exige « Gérer les messages » : un refus est sans conséquence.
		await reaction.remove().catch(() => null)

		if (reactions.size === 0) {
			await invitation.edit({
				embeds: [
					buildShifumiEmbed(
						`Personne n'a accepté le shifumi de ${challenger.toString()} 😕`,
					),
				],
				files: [file],
			})
			return
		}
		// Les réactions de l'auteur sont exclues du filtre mais présentes dans le cache.
		const opponent = reactions
			.first()
			?.users.cache.find((user) => !user.bot && user.id !== challenger.id)
		if (opponent === undefined) {
			await invitation.edit({
				content: "Impossible de récupérer l'adversaire 😕",
				embeds: [],
				components: [],
				files: [],
			})
			return
		}

		try {
			await runShifumiRound({ message: invitation, challenger, opponent, file })
		} catch (error) {
			context.logger.error({ error, messageId: invitation.id }, 'Échec du shifumi')
		}
	},
})
