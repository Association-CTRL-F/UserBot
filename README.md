# UserBot

Bot du serveur Discord d'Entraide Informatique - Capetlevrai

[![Release](https://img.shields.io/github/v/release/Association-CTRL-F/UserBot?include_prereleases)](https://github.com/Association-CTRL-F/UserBot/releases)

## Table des matières

- [Table des matières](#table-des-matières)
- [Mise en place du bot](#mise-en-place-du-bot)
	- [Création du bot](#création-du-bot)
	- [Invitation du bot](#invitation-du-bot)
	- [Base de données](#base-de-données)
	- [Déploiement des commandes](#déploiement-des-commandes)
	- [Configuration du bot](#configuration-du-bot)
- [Setup en production](#setup-en-production)
	- [Setup avec Node.js](#setup-avec-nodejs)
	- [Setup dans un container avec Docker et Docker Compose](#setup-dans-un-container-avec-docker-et-docker-compose)
- [Développement](#développement)

## Mise en place du bot

### Création du bot

[Cliquez ici](https://discordjs.guide/preparations/setting-up-a-bot-application.html#creating-your-bot) pour accéder à un tutoriel (en anglais) tiré du [guide officiel de Discord.js](https://discordjs.guide/) pour créer votre bot.

Une fois le bot créé, dans la section "Bot", il faudra activer l'intent privilégié "PRESENCE INTENT", "SERVER MEMBERS INTENT" et "MESSAGE CONTENT INTENT". Si votre bot n'est pas vérifié, il faut simplement activer le bouton. Sinon, voici quelques ressources pour activer les intents : [Discords FAQ](https://dis.gd/gwupdate), [Discord Support](https://dis.gd/contact).

Une fois votre application et bot créés, vous devez récupérer le token du bot (`DISCORD_TOKEN`) ainsi que l'ID de l'application (`DISCORD_APPLICATION_ID`).

### Invitation du bot

Pour inviter le bot sur un serveur, il faut créer un lien d'invitation. Il est nécessaire d'avoir l'ID du client. Voici le lien type utilisé pour ce bot : `https://discord.com/oauth2/authorize?client_id=INSERT_CLIENT_ID_HERE&permissions=8&scope=bot%20applications.commands`.

> Remplacez `INSERT_CLIENT_ID_HERE` par l'ID de votre application.

> `permissions=8` correspond aux permissions d'invitation du bot. Vous pouvez modifier le code des permissions avec un [calculateur de permissions](https://discordapi.com/permissions.html). `8` accorde au bot la permission administrateur. Veuillez noter qu'il est nécessaire d'avoir [l'authentification à deux facteurs](https://support.discord.com/hc/fr/articles/219576828-Mise-en-place-de-l-authentification-%C3%A0-deux-facteurs) activée sur le compte du propriétaire du bot pour utiliser les permissions suivantes : Manage Channels, Manage Roles, Manage Messages.

### Base de données

Le bot utilise **trois bases MariaDB/MySQL distinctes** sur le même serveur :

| Base                 | Variable             | Contenu                                                                   |
| -------------------- | -------------------- | ------------------------------------------------------------------------- |
| UserBot              | `DB_NAME_USERBOT`    | Données propres au bot (rappels, mutes, giveaways, commandes perso, etc.) |
| Modération           | `DB_NAME_MODERATION` | Historique partagé : `bans_logs`, `warnings_logs`, `demandes_logs`        |
| URLs courtes         | `DB_NAME_URLS_API`   | Clés de l'API d'URLs courtes (table `keys`)                               |

Les bases de modération et d'URLs courtes sont partagées avec d'autres services et ne sont pas gérées par ce dépôt. Seule la base UserBot l'est :

- **Nouvelle installation** : importez le schéma [`config/BDD/userbot.sql`](config/BDD/userbot.sql) dans une base vide.
- **Mise à jour d'une base existante** : exécutez la migration idempotente [`config/BDD/migrate.sql`](config/BDD/migrate.sql) (MariaDB 10.4+). Elle renomme les anciennes tables, migre les données, puis supprime les tables obsolètes après validation :
	```bash
	mariadb -u USER -p BASE_USERBOT \
	  --init-command="SET @USERBOT_GUILD_ID='ID_DU_SERVEUR'" \
	  < config/BDD/migrate.sql
	```

> Le bot refuse de démarrer si la table `schema_migrations` est absente ou si sa version est inférieure à 2. Faites une sauvegarde avant toute migration. Les anciens scripts sont conservés dans [`config/BDD/legacy`](config/BDD/legacy) pour historique uniquement.

### Déploiement des commandes

Le démarrage du bot n'enregistre pas les commandes slash auprès de Discord. Après une installation, ou après l'ajout ou la modification d'une commande, lancez :

```bash
npm run commands:deploy
```

> Si `DISCORD_DEV_GUILD_ID` est renseigné, les commandes sont déployées instantanément sur ce serveur uniquement. Sinon, elles sont déployées globalement, ce qui peut prendre un certain temps.

### Configuration du bot

La configuration du serveur est stockée dans le fichier `config.json`. Elle peut être modifiée directement dans le fichier ou depuis Discord avec la commande `/setup`, qui réécrit le fichier sans écraser les autres paramètres :

* `/setup view` : voir la configuration du serveur
* `/setup bot` : texte de présence (`off` pour le désactiver), préfixe des commandes personnalisées (`!` par défaut, 1 à 5 caractères) et durée du rôle nouveau membre (`30m` par défaut)
* `/setup channel` : salon départs-arrivées, signalements, logs messages, logs bannissements, logs rôles, médiation, configuration, upgrade, blabla, bons plans
* `/setup role` : rôles @Membres, nouveau membre, @Muted, @STAFF éditeurs, @Modos, @Certifiés
* `/setup manager` : listes de salons (création de vocaux, sans logs, sans texte, threads automatiques). Les IDs doivent être séparés par des virgules (`123456789012345678,123456789012345678`) ; `off` vide la liste.

La commande `/doctor` vérifie la connexion à la base, la version du schéma SQL, la connexion Discord, les workers et l'existence des salons et rôles configurés.

## Setup en production

L'application est capable de tourner sous plusieurs environnements :

- n'importe quel environnement avec Node.js d'installé
- dans un container Docker avec Docker Compose

Dans les deux cas, la base de données doit être préparée au préalable. _cf. [Base de données](#base-de-données)_

### Setup avec Node.js

#### Prérequis

1. Il est nécessaire d'avoir [Node.js](https://nodejs.org/fr) v24 ou plus récent d'installé sur votre machine.

	> Utilisez la commande `node -v` pour vous assurer que Node est bien installé et que sa version est suffisante.

2. Téléchargez le code de l'application sur votre machine. _cf. [Télécharger le code de l'application sur votre machine](#download)_

3. Il faut au préalable installer les dépendances de l'application avant de lancer celle-ci en utilisant la commande `npm ci`.

	> Toutes les dépendances vont être installées, y compris celles prévues pour les développeurs, car le package [dotenv](https://www.npmjs.com/package/dotenv) est nécessaire pour charger `bot.env`. Si toutefois vous fournissez les variables d'environnement à l'application par vos propres moyens (avec `NODE_ENV=production`), seule la commande `npm ci --omit=dev` est nécessaire.

4. Dans le dossier `config/env`, copiez `bot.example.env` en `bot.env`, puis renseignez les variables d'environnement. _cf. [Variables d'environnement](#environnement)_

5. Dans le dossier `config/env`, copiez `config.example.json` en `config.json`, puis renseignez au minimum `guild.GUILD_ID`. _cf. [Configuration du bot](#configuration-du-bot)_

6. Dans le dossier `config/env`, copiez `banEmotesAtJoin.example.json` en `banEmotesAtJoin.json`, puis modifiez son contenu. _cf. [Bannissement par réaction](#ban-emotes)_

7. Déployez les commandes slash avec `npm run commands:deploy`.

#### Lancement et arrêt de l'application

-   Vous pouvez utiliser `npm start` pour lancer l'application.

-   Vous pouvez utiliser la combinaison de touches `Ctrl + C` ou fermer la fenêtre de commandes pour arrêter l'application. Le bot s'arrête proprement (workers stoppés, connexions fermées).

> Vous pouvez utiliser un gestionnaire d'application comme [PM2](https://pm2.keymetrics.io) pour faciliter la gestion de l'application. _cf. [Managing your bot process with PM2](https://discordjs.guide/improving-dev-environment/pm2.html)_

### Setup dans un container avec Docker et Docker Compose

#### Prérequis

1. Il est nécessaire d'avoir [Docker](https://docs.docker.com/get-docker) ainsi que [Docker Compose](https://docs.docker.com/compose/install) d'installés.
	> Utilisez les commandes `docker -v` et `docker compose version` pour vérifier que les deux applications sont bien installées.

2. Créez les fichiers `bot.env`, `config.json` et `banEmotesAtJoin.json` dans le dossier `config/env` ainsi que le fichier `docker-compose.yml` dans le dossier `docker` :
	```bash
	mkdir -p config/env docker
	touch config/env/bot.env config/env/config.json config/env/banEmotesAtJoin.json
	touch docker/docker-compose.yml
	```

   - Configurez le fichier `bot.env`. _cf. [Variables d'environnement](#environnement)_

   - Configurez le fichier `config.json`. _cf. [Configuration du bot](#configuration-du-bot)_

   - Configurez le fichier `banEmotesAtJoin.json`. _cf. [Bannissement par réaction](#ban-emotes)_

   - Copiez le contenu du fichier [docker/docker-compose.yml](docker/docker-compose.yml) dans le fichier du même emplacement sur votre machine. Il correspond au fichier de configuration pour Docker Compose.

> La structure des dossiers et fichiers devrait ressembler à ça :
> ```
> .
> ├── config
> │   └── env
> │       ├── bot.env
> │       ├── config.json
> │       └── banEmotesAtJoin.json
> └── docker
>     └── docker-compose.yml
> ```

> Le dossier `config/env` est monté en lecture-écriture dans le container : `/setup` y réécrit `config.json`. Il doit donc être accessible en écriture par l'UID 1000 (utilisateur du container).

#### Lancement de l'application

-   Lancez l'application avec `docker compose -f ./docker/docker-compose.yml up -d` (ou `npm run docker:start` depuis le dépôt).

> L'image utilisée est `registry.ctrl-f.info/ctrlfdocker/userbot`, hébergée sur le registre privé de l'association. Elle est publiée à chaque tag de version (`vX.Y.Z`), qui crée aussi la [release GitHub](https://github.com/Association-CTRL-F/UserBot/releases). Par défaut, `docker-compose.yml` utilise le tag `latest`. Pour figer une version, utilisez la variable `USERBOT_IMAGE`, par exemple `USERBOT_IMAGE=registry.ctrl-f.info/ctrlfdocker/userbot:26.6.1`. Un `docker login registry.ctrl-f.info` est nécessaire au préalable.

> Le container expose un healthcheck sur le port 3000 : `/health/live` (processus vivant) et `/health/ready` (Discord connecté, base joignable, workers actifs).

> Pour plus d'infos sur les technologies liées à Docker utilisées ici, vous pouvez consulter leur [documentation](https://docs.docker.com/reference) ou leur [manuel](https://docs.docker.com/engine).

#### Arrêt de l'application

-   Vous pouvez utiliser la commande `docker compose -f ./docker/docker-compose.yml stop` pour stopper le container. Pour le supprimer, utilisez la commande `docker compose -f ./docker/docker-compose.yml down` (ou `npm run docker:stop`).

## Développement

```bash
npm test                 # lint + tests unitaires + vérification Prettier (exécuté par la CI)
npm run test:unit        # tests unitaires uniquement (node --test)
npm run lint             # ESLint
npm run format           # formatage Prettier
npm run docker:build     # construit l'image locale et lance le container
```

## Ressources

<details id='download'>
<summary><b>Télécharger le code de l'application sur votre machine</b></summary>

Vous pouvez télécharger le code de l'application sur votre machine

-   en [clonant le repository](https://docs.github.com/en/free-pro-team@latest/github/creating-cloning-and-archiving-repositories/cloning-a-repository)
-   ou en téléchargeant le code source

</details>

<details id='environnement'>
<summary><b>Variables d'environnement</b></summary>

Le bot repose sur les variables d'environnement pour pouvoir fonctionner. Exemple complet disponible [ici](config/env/bot.example.env).

#### Obligatoires

| Variable               | Description                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| DISCORD_TOKEN          | [Token secret du bot Discord](https://discordjs.guide/preparations/setting-up-a-bot-application.html#your-token) |
| DISCORD_APPLICATION_ID | ID de l'application Discord (nécessaire uniquement pour `npm run commands:deploy`)                               |
| DB_HOST                | Serveur MariaDB/MySQL                                                                                            |
| DB_USER                | Nom d'utilisateur de la base                                                                                     |
| DB_PASS                | Mot de passe de la base (peut être vide, mais la variable doit exister)                                          |
| DB_NAME_USERBOT        | Base de données du bot                                                                                           |
| DB_NAME_MODERATION     | Base de données de modération (distincte des deux autres)                                                        |
| DB_NAME_URLS_API       | Base de données des URLs courtes (distincte des deux autres)                                                     |

#### Facultatives

| Variable                    | Défaut                      | Description                                                         |
| --------------------------- | --------------------------- | ------------------------------------------------------------------- |
| NODE_ENV                    |                             | `production` désactive le chargement de `config/env/bot.env`        |
| DISCORD_DEV_GUILD_ID        |                             | Serveur de test pour déployer les commandes instantanément          |
| DB_PORT                     | `3306`                      | Port de la base                                                     |
| DB_POOL_SIZE                | `10`                        | Nombre de connexions par base                                       |
| CONFIG_PATH                 | `./config/env/config.json`  | Chemin du fichier de configuration du serveur                       |
| TIMEZONE                    | `Europe/Paris`              | Fuseau horaire d'affichage des dates                                |
| HEALTH_PORT                 | `3000`                      | Port du serveur de healthcheck                                      |
| SCHEDULER_INTERVAL_MS       | `10000`                     | Intervalle de traitement des rappels, mutes et giveaways            |
| LOG_LEVEL                   | `info`                      | `debug`, `info`, `warn`, `error` ou `fatal`                         |
| LOG_PRETTY                  | `false`                     | Logs lisibles plutôt que JSON                                       |
| AUDIT_RETENTION_DAYS        | `180`                       | Durée de conservation du journal d'audit                            |
| TASK_HISTORY_RETENTION_DAYS | `90`                        | Durée de conservation des rappels terminés et signalements traités  |

> Pour pouvoir récupérer les identifiants (ID) sur Discord, il faut [activer le mode développeur](https://support.discord.com/hc/fr/articles/206346498-O%C3%B9-trouver-l-ID-de-mon-compte-utilisateur-serveur-message).

</details>

<details id='ban-emotes'>
<summary><b>Bannissement par réaction</b></summary>

#### Fichier banEmotesAtJoin.json

> Exemple disponible [ici](config/env/banEmotesAtJoin.example.json) :
> ```js
> [
> 	// Réaction sous forme d'émoji unicode ou son ID, texte de raison
> 	["🔨", "Reason 1"],
> 	["🧹", "Reason 2"],
> 	["123456789123456789", "Reason 3"],
> 	["123456789123456789", "Reason 4"]
> ]
> ```

-  Pour récupérer les émojis :
   - unicode : mettre un `\` avant l'émoji. Exemple : pour `:white_check_mark:`, l'émoji unicode est `✅`.
   - personnalisés : mettre un `\` avant l'émoji et récupérer l'ID. Exemple : pour `\<:lul:719519281682972703>`, l'ID est `719519281682972703`.

</details>
