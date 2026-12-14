import { ComponentType, MessageFlags } from 'discord.js'
import type { AttachmentBuilder, Message, User } from 'discord.js'
import { formatDiscordTimestamp } from '../../shared/format_discord_timestamp.ts'
import { buildShifumiButtons } from './build_shifumi_buttons.ts'
import { buildShifumiEmbed } from './build_shifumi_embed.ts'
import { describeShifumiEnd } from './describe_shifumi_end.ts'
import { parseShifumiChoice } from './parse_shifumi_choice.ts'
import type { ShifumiChoice } from './shifumi_choice.ts'

const CHOICE_TIME_MS = 10_000

type ShifumiRound = {
	/** Message de l'invitation : édité avec le jeton du bot, il n'expire jamais. */
	readonly message: Message
	readonly challenger: User
	readonly opponent: User
	readonly file: AttachmentBuilder
}

/** Manche de 10 secondes : chaque joueur choisit avec les boutons, puis le résultat est affiché. */
export async function runShifumiRound(round: Readonly<ShifumiRound>): Promise<void> {
	const { message, challenger, opponent, file } = round
	await message.edit({
		embeds: [
			buildShifumiEmbed(
				`${opponent.toString()} a accepté le shifumi avec ${challenger.toString()} !\n\nCliquez chacun sur un des boutons ci-dessous pour valider votre choix.\n\nTemps : ${formatDiscordTimestamp(Date.now() + CHOICE_TIME_MS, true)}`,
			),
		],
		files: [file],
		components: [buildShifumiButtons()],
	})

	const choices = new Map<string, ShifumiChoice>()
	const collector = message.createMessageComponentCollector({
		componentType: ComponentType.Button,
		time: CHOICE_TIME_MS,
	})
	collector.on('collect', (click) => {
		const choice = parseShifumiChoice(click.customId.split(':')[1])
		const isPlayer = click.user.id === challenger.id || click.user.id === opponent.id
		let content = 'Réponse enregistrée 👌'
		if (!isPlayer || choice === null) {
			content = 'Tu ne fais pas partie du jeu 😬'
		} else if (choices.has(click.user.id)) {
			content = 'Tu as déjà validé ta réponse 😬'
		} else {
			choices.set(click.user.id, choice)
		}
		click.reply({ content, flags: MessageFlags.Ephemeral }).catch(() => null)
	})

	await new Promise<void>((resolve) => {
		collector.once('end', () => {
			resolve()
		})
	})
	await message.edit({
		embeds: [
			buildShifumiEmbed(
				describeShifumiEnd({
					challenger: challenger.toString(),
					opponent: opponent.toString(),
					challengerChoice: choices.get(challenger.id) ?? null,
					opponentChoice: choices.get(opponent.id) ?? null,
				}),
			),
		],
		files: [file],
		components: [],
	})
}
