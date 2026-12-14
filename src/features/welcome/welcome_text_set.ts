export type WelcomeTextSet = {
	/** Clés des modèles : un embed par clé, dans l'ordre. */
	readonly keys: readonly string[]
	/** Image jointe au premier embed (dans `config/`). */
	readonly imageName: string
	/** Ajoute « Mis à jour le … » au dernier embed. */
	readonly showUpdatedAt: boolean
}
