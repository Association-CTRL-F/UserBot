export default {
	data: {
		name: 'form-edit',
	},
	interaction: async (modal, client) => {
		await modal.deferReply()

		// Acquisition du nom et du contenu
		const nom = modal.fields.getTextInputValue('form-edit-name').trim().toLowerCase()
		const contenu = modal.fields.getTextInputValue('form-edit-content').trim()

		// Acquisition de la base de données
		const bdd = client.config.db.pools.userbot
		if (!bdd) {
			return modal.editReply({
				content: 'Une erreur est survenue lors de la connexion à la base de données 😕',
			})
		}

		// Vérification si le formulaire existe
		let form = null
		try {
			const sql =
				'SELECT id, template_key AS name, content FROM message_templates WHERE guild_id = ? AND template_key = ?'
			const data = [modal.guildId, nom]
			const [result] = await bdd.execute(sql, data)
			form = result[0] ?? null
		} catch (error) {
			console.error(error)
			return modal.editReply({
				content:
					'Une erreur est survenue lors de la vérification du nom du formulaire en base de données 😕',
			})
		}

		// Vérification si le formulaire existe bien
		if (!form) {
			return modal.editReply({
				content: `Le formulaire **${nom}** n'existe pas 😕`,
			})
		}

		// Mise à jour du formulaire en base de données
		try {
			const sql =
				'UPDATE message_templates SET content = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP(3) WHERE guild_id = ? AND template_key = ?'
			const data = [contenu, modal.user.id, modal.guildId, nom]

			await bdd.execute(sql, data)
		} catch (error) {
			console.error(error)
			return modal.editReply({
				content:
					'Une erreur est survenue lors de la mise à jour du formulaire en base de données 😕',
			})
		}

		return modal.editReply({
			content: `Le formulaire **${nom}** a bien été modifié 👌`,
		})
	},
}
