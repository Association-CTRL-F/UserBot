import type { ChatInputCommandInteraction } from 'discord.js'
import type { AppContext } from '../../../app/app_context.ts'
import { describeSanctionDmStatus } from '../describe_sanction_dm_status.ts'
import { runDeferredCommand } from '../run_deferred_command.ts'
import { sendSanctionDm } from '../send_sanction_dm.ts'
import type { SanctionDmStatus } from '../send_sanction_dm.ts'
import { buildWarnDm } from './build_warn_dm.ts'
import { WarningRepository } from './warning_repository.ts'

export async function warnsCreate(
	interaction: ChatInputCommandInteraction<'cached'>,
	context: AppContext,
): Promise<void> {
	const user = interaction.options.getUser('membre', true)
	const reason = interaction.options.getString('raison', true).trim()
	const notify = interaction.options.getBoolean('notify', true)
	// Comme avant : on conserve le lien de la pièce jointe dans la base de modération.
	const preuve = interaction.options.getAttachment('preuve')?.url ?? null

	await runDeferredCommand(interaction, { ephemeral: false }, async () => {
		// Le message est préparé avant l'insertion : aucune écriture si sa préparation échoue.
		const dmEmbed = notify ? await buildWarnDm(context, interaction.guild, reason) : null

		await new WarningRepository(context.db.moderation).create({
			discordId: user.id,
			username: user.username,
			avatar: user.avatar,
			executorId: interaction.user.id,
			executorUsername: interaction.user.username,
			reason,
			preuve,
			timestamp: Math.round(Date.now() / 1000),
		})

		const dmStatus: SanctionDmStatus | null =
			dmEmbed === null ? null : await sendSanctionDm(user, dmEmbed, context.logger)
		const member = await interaction.guild.members.fetch(user.id).catch(() => null)

		const dmNote = dmStatus === null ? '' : describeSanctionDmStatus(dmStatus)
		await interaction.editReply({
			content: [
				`⚠️ \`${user.tag}\` a reçu un avertissement`,
				`Raison : ${reason}`,
				`Notification en message privé : ${notify ? 'Oui' : 'Non'}${dmNote === '' ? '' : `\n${dmNote}`}`,
				preuve === null ? null : `Preuve : <${preuve}>`,
				member === null ? "ℹ️ Le membre n'est plus présent sur le serveur." : null,
			]
				.filter((line) => line !== null)
				.join('\n\n'),
		})
	})
}
