import { randomUUID } from 'node:crypto'
import { ComponentType, MessageFlags } from 'discord.js'
import type {
	ActionRowBuilder,
	ButtonBuilder,
	ChatInputCommandInteraction,
	EmbedBuilder,
} from 'discord.js'
import type { Logger } from '../../core/logger/logger.ts'
import { buildPaginationRow } from './build_pagination_row.ts'
import { getPageSlice } from './get_page_slice.ts'
import type { PageSlice } from './get_page_slice.ts'
import { parsePageDirection } from './parse_page_direction.ts'
import { resolvePageChange } from './resolve_page_change.ts'

const IDLE_MS = 120_000

export type PaginatorOptions<T> = {
	/** Interaction déjà différée (`deferReply`) : le paginateur édite la réponse. */
	readonly interaction: ChatInputCommandInteraction<'cached'>
	readonly items: readonly T[]
	readonly pageSize: number
	/** Construit l'embed d'une page ; le pied « Page : x / y » est ajouté par le paginateur. */
	readonly buildEmbed: (slice: Readonly<PageSlice<T>>) => EmbedBuilder
	readonly logger: Logger
}

type RenderedPage = {
	readonly page: number
	readonly totalPages: number
	readonly embeds: EmbedBuilder[]
	readonly components: ActionRowBuilder<ButtonBuilder>[]
}

/**
 * Affiche une liste paginée avec des boutons ◀ ▶ gérés par un collecteur local (120 s d'inactivité).
 * Seul l'auteur de la commande peut changer de page. Rend la main après l'affichage de la
 * première page ; le collecteur continue en arrière-plan.
 */
export async function runPaginator<T>(options: Readonly<PaginatorOptions<T>>): Promise<void> {
	const { interaction, items, pageSize, logger } = options
	const token = randomUUID().slice(0, 8)

	const render = (requestedPage: number): RenderedPage => {
		const slice = getPageSlice(items, requestedPage, pageSize)
		const embed = options
			.buildEmbed(slice)
			.setFooter({ text: `Page : ${slice.page} / ${slice.totalPages}` })
		return {
			page: slice.page,
			totalPages: slice.totalPages,
			embeds: [embed],
			components:
				slice.totalPages > 1
					? [buildPaginationRow(token, slice.page, slice.totalPages)]
					: [],
		}
	}

	let current = render(1)
	const message = await interaction.editReply({
		embeds: current.embeds,
		components: current.components,
	})
	if (current.totalPages <= 1) {
		return
	}

	const logFailure = (reason: string) => (error: unknown) => {
		logger.warn({ error, messageId: message.id }, reason)
	}

	const collector = message.createMessageComponentCollector({
		componentType: ComponentType.Button,
		idle: IDLE_MS,
		filter: (click) => parsePageDirection(click.customId, token) !== null,
	})

	collector.on('collect', (click) => {
		const direction = parsePageDirection(click.customId, token)
		if (direction === null) {
			return
		}
		if (click.user.id !== interaction.user.id) {
			click
				.reply({
					content: 'Seul l’auteur de la commande peut changer de page.',
					flags: MessageFlags.Ephemeral,
				})
				.catch(logFailure('Réponse à un clic de pagination impossible'))
			return
		}
		current = render(resolvePageChange(current.page, direction, current.totalPages))
		click
			.update({ embeds: current.embeds, components: current.components })
			.catch(logFailure('Changement de page impossible'))
	})

	collector.on('end', () => {
		message
			.edit({ components: [] })
			.catch(logFailure('Retrait des boutons de pagination impossible'))
	})
}
