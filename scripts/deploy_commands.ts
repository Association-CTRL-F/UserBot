import { REST, Routes } from 'discord.js'
import { z } from 'zod'
import { buildHandlerIndex } from '../src/app/build_handler_index.ts'
import { registry } from '../src/app/registry.ts'

const deployEnvSchema = z.object({
	DISCORD_TOKEN: z.string({ error: 'manquante' }).trim().min(1, 'ne doit pas être vide'),
	DISCORD_APPLICATION_ID: z.string({ error: 'manquante' }).trim().min(1, 'ne doit pas être vide'),
	DISCORD_DEV_GUILD_ID: z.string().trim().min(1).optional(),
})

async function deploy(): Promise<void> {
	const parsed = deployEnvSchema.safeParse(process.env)
	if (!parsed.success) {
		const issues = parsed.error.issues.map(
			(issue) => `${issue.path.join('.')} (${issue.message})`,
		)
		console.error(`Environnement invalide : ${issues.join(', ')}`)
		process.exitCode = 1
		return
	}
	const env = parsed.data

	const body = buildHandlerIndex(registry)
		.allCommands()
		.map((command) => command.data.toJSON())
	const rest = new REST({ version: '10' }).setToken(env.DISCORD_TOKEN)

	if (env.DISCORD_DEV_GUILD_ID) {
		await rest.put(
			Routes.applicationGuildCommands(env.DISCORD_APPLICATION_ID, env.DISCORD_DEV_GUILD_ID),
			{ body },
		)
		console.log(`${body.length} commandes déployées sur le serveur de développement`)
	} else {
		await rest.put(Routes.applicationCommands(env.DISCORD_APPLICATION_ID), { body })
		console.log(`${body.length} commandes globales déployées`)
	}
}

try {
	await deploy()
} catch (error) {
	console.error(
		`Déploiement impossible : ${error instanceof Error ? error.message : String(error)}`,
	)
	process.exitCode = 1
}
