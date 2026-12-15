# UserBot

Bot du serveur Discord d'Entraide Informatique - Capetlevrai, maintenu par l'association CTRL-F.

[![Release](https://img.shields.io/github/v/release/Association-CTRL-F/UserBot?include_prereleases)](https://github.com/Association-CTRL-F/UserBot/releases)

Le bot est écrit en TypeScript, exécuté directement par Node.js (pas d'étape de compilation), avec discord.js v14 et MariaDB/MySQL. Il fonctionne sur **un seul serveur Discord**.

## Table des matières

- [Fonctionnalités](#fonctionnalités)
- [Mise en place du bot](#mise-en-place-du-bot)
  - [Création du bot](#création-du-bot)
  - [Invitation du bot](#invitation-du-bot)
  - [Bases de données](#bases-de-données)
  - [Configuration](#configuration)
  - [Déploiement des commandes](#déploiement-des-commandes)
- [Lancement](#lancement)
  - [Avec Node.js](#avec-nodejs)
  - [Avec Docker](#avec-docker)
- [Développement](#développement)
- [Changements par rapport à l'ancien bot](#changements-par-rapport-à-lancien-bot)
- [Ressources](#ressources)

## Fonctionnalités

Les permissions indiquées sont les permissions par défaut des commandes sur Discord : Discord n'affiche la commande qu'aux membres qui les ont, sauf si les réglages d'intégration du serveur (Paramètres du serveur > Intégrations > UserBot) l'ouvrent à d'autres rôles. Le bot s'en remet à Discord pour les commandes, les modales et les messages éphémères ; il ne revérifie lui-même que les boutons et menus des messages publics. « Tous » = aucune permission requise. Toute commande ou composant protégé par une permission est enregistré dans le journal d'audit du bot (table `audit_events`).

### Modération

| Commande | Description | Permission |
| --- | --- | --- |
| `/ban` | Bannit un membre (raison, preuve, nombre de jours de messages à supprimer) | Bannir des membres |
| `/unban` | Lève le bannissement d'un utilisateur | Bannir des membres |
| menu utilisateur `ban_scam` | Bannit un compte piraté, avec le message privé du modèle `ban_scam` | Bannir des membres |
| `/warns view`, `create`, `edit`, `del`, `clear` | Gère les avertissements d'un membre (consultation, création avec message privé facultatif, modification, suppression) | Exclure temporairement des membres |
| menu message `warn_command` | Avertit l'auteur d'un message | Exclure temporairement des membres |
| `/mute member`, `/mute members` | Rend muet un ou plusieurs membres (durée en minutes, fil de médiation facultatif). Les mutes survivent aux redémarrages | Exclure temporairement des membres |
| `/unmute member`, `/unmute members` | Lève un ou plusieurs mutes | Exclure temporairement des membres |
| `/whois` | Informations sur un membre : compte, rôles, bans, avertissements, demandes | Tous |
| `/slowmode set`, `/slowmode clear` | Mode lent d'un salon, avec fin programmée (durable) | Gérer les salons |
| `/clean` | Supprime les derniers messages d'un salon (1 à 99, sans les épinglés) | Gérer les messages |
| menu message `hors_sujet` | Supprime un message hors sujet et prévient l'auteur dans BLABLA | Gérer les messages |
| menu message `stop_spam` | Supprime un message de spam et prévient l'auteur | Gérer les messages |
| `/staff roles` | Le staff choisit ses rôles staff depuis un menu | Gérer les rôles |
| menu utilisateur `give_member_role` | Donne le rôle membre à un utilisateur (logué dans les logs de rôles) | Gérer les rôles |

### Signalements et anti-spam

| Fonction | Description | Permission |
| --- | --- | --- |
| menu message `signaler` | Signale un message aux modérateurs (salon `REPORT_CHANNEL_ID`) | Tous |
| réaction 🚨 | Même signalement en réagissant au message. Un seul rapport par message, mis à jour à chaque signaleur ; le message est supprimé au 4e signaleur | Tous |
| Anti-spam cross-salons | Détecte un même contenu (texte ou images, via un hash perceptuel) posté dans plusieurs salons, applique une sanction temporaire et envoie un rapport avec les boutons `spam-action:*` (bannir, lever la sanction…) | Boutons : une seule de ces permissions suffit pour toute décision : Administrateur, Bannir, Exclure temporairement, Gérer les messages |

### Messages automatiques, citations, alertes

| Fonction | Description |
| --- | --- |
| Citations | Un lien vers un message Discord (5 maximum par message) est transformé en citation, si l'auteur peut voir le salon source |
| Salut à la mention | Le bot salue celui qui le mentionne directement |
| `/alertme view`, `create`, `del` (tous) | Alertes : un message privé quand un mot ou une phrase est écrit dans le serveur (25 alertes maximum par membre) |
| Salons sans texte (`NOTEXT_MANAGER_CHANNELS_IDS`) | Les messages sans pièce jointe y sont supprimés |
| Salons à fils (`THREADS_MANAGER_CHANNELS_IDS`) | Chaque message reçoit ⬆️ ⬇️ 💬 ; cliquer sur 💬 ouvre un fil |
| Pseudos | Un pseudo non conforme (caractères exotiques) est remplacé par un pseudo propre |

### Commandes personnalisées

| Commande | Description | Permission |
| --- | --- | --- |
| `<préfixe>nom` (par défaut `!nom`) | Exécute une commande personnalisée (4 s de délai entre deux usages) | Tous |
| `/commands view` | Liste les commandes, ou détaille l'une d'elles | Tous |
| `/stats commands` | Statistiques d'utilisation des commandes | Tous |
| `/commands-admin create`, `edit`, `del` | Crée, modifie ou supprime une commande (nom, alias, contenu, bouton lien) | Gérer le serveur |
| menu utilisateur `userdiag` | Envoie à un membre le contenu de la commande personnalisée nommée `userdiag` (à créer) | Tous |

### Modèles de messages et formulaires

Les messages privés de modération et les formulaires sont des **modèles** stockés en base.

| Commande | Description | Permission |
| --- | --- | --- |
| `/form edit`, `create`, `delete`, `view` | Modifie, crée, supprime (retour au modèle par défaut) ou prévisualise un modèle | Gérer le serveur |
| `/config`, menu utilisateur `config` | Envoie en message privé le formulaire de config (délai de 60 s) | Tous |
| `/upgrade`, menu utilisateur `upgrade` | Idem pour le formulaire d'upgrade | Tous |

### Rappels, giveaways, votes

| Commande | Description | Permission |
| --- | --- | --- |
| `/remind view`, `create`, `edit`, `del` | Rappels durables (délai minimal de 10 s, rappel privé, répétition) | Tous |
| `/giveaway view`, `create`, `edit`, `del`, `start`, `end`, `cancel`, `reroll` | Giveaways durables : brouillon, lancement, fin anticipée, annulation, nouveau tirage | Gérer le serveur |
| `/vote create`, `edit` | Vote Oui / Peut-être / Non (anonyme ou non, fil facultatif). L'édition est réservée à l'auteur (ou à Gérer les messages) | Tous |

### Salons vocaux temporaires

Un membre qui rejoint un salon de `VOICE_MANAGER_CHANNELS_IDS` obtient son propre salon vocal, supprimé quand il est vide. `/nomic` (tous) crée, pour le salon vocal personnalisé où se trouve le membre, un salon textuel « no mic » réservé à ceux qui y sont connectés ; il disparaît avec le vocal.

### Accueil des membres

- Arrivée et départ sont logués dans `LEAVE_JOIN_CHANNEL_ID`.
- **Rôle d'arrivée** (`JOIN_ROLE_ID`) retiré automatiquement après `TIMEOUT_JOIN`, ou dès le premier message dans BLABLA. Il survit aux redémarrages.
- **Bannissement par réaction** : sous le log d'arrivée, le bot propose les réactions de `banEmotesAtJoin.json` ; un modérateur choisit, confirme, et le membre est banni avec la raison associée.
- Un mute en cours est rétabli quand le membre revient.

### Logs

Bans et débans (`LOGS_BANS_CHANNEL_ID`), messages supprimés avec pièces jointes et auteur de la suppression (`LOGS_MESSAGES_CHANNEL_ID`, hors salons `NOLOGS_MANAGER_CHANNELS_IDS`), changements de rôles faits par le bot (`LOGS_ROLES_CHANNEL_ID`).

### Jeux et outils

| Commande | Description | Permission |
| --- | --- | --- |
| `/cf` | Pile ou face | Tous |
| `/dé` | Lancer de dé | Tous |
| `/shifumi` | Pierre, feuille, ciseaux contre un autre membre | Tous |
| `/calc` | Calculatrice isolée (délai et ressources limités) | Tous |
| `/infos bot`, `/infos server` | Informations sur le bot et le serveur | Tous |
| `/ping` | Latence de l'API et du bot | Tous |
| `/bp create`, `end`, `del` | Bons plans (publiés dans `BP_CHANNEL_ID`) | Gérer le serveur |
| `/affiliate simple`, `/affiliate multi` | Raccourcit des liens avec l'API d'URLs courtes (clé liée au membre dans la base `urls_api`, 10 liens maximum) | Tous (clé requise) |

### Administration

| Commande | Description | Permission |
| --- | --- | --- |
| `/setup view` | Affiche la configuration actuelle (réponse éphémère) | Administrateur |
| `/setup bot` | `presence` (texte de présence, `off` pour l'effacer), `prefixe` (1 à 5 caractères), `timeout_join` (durée comme `30m`, 1 minute minimum), `fuseau` (fuseau IANA, par exemple `Europe/Paris`) | Administrateur |
| `/setup channel` | `type` (un des salons de `guild.channels`) + `salon` (textuel ou d'annonces) | Administrateur |
| `/setup role` | `type` (un des rôles de `guild.roles`) + `role` | Administrateur |
| `/setup manager` | `type` (une des 4 listes de salons) + `salons` (IDs séparés par des virgules, ou `off`) | Administrateur |
| `/setup reset` | Supprime la configuration en base : `config.json` redevient la référence | Administrateur |
| `/doctor` | Diagnostic : connexion aux 3 bases, version du schéma, Discord, scheduler, salons, rôles et listes configurés, permissions du bot, `banEmotesAtJoin.json`, modèles requis, éléments bloqués en échec (rappels, mutes, tâches planifiées, giveaways), `TIMEOUT_JOIN` | Administrateur |

Le bot n'écrit jamais `config.json` (géré par l'infra, dépôt infra-backup). Le premier `/setup` enregistre la configuration complète en base (table `guild_config`) : tant qu'elle existe, c'est elle qui est utilisée et `config.json` est ignoré, ce que le démarrage signale par une ligne INFO « Utilisation de la configuration en base ». `/setup view` indique l'origine de la configuration et les clés qui diffèrent du fichier ; `/setup reset` supprime la configuration en base.

## Mise en place du bot

### Création du bot

[Cliquez ici](https://discordjs.guide/preparations/setting-up-a-bot-application.html#creating-your-bot) pour accéder à un tutoriel (en anglais) tiré du [guide officiel de Discord.js](https://discordjs.guide/) pour créer votre bot.

Une fois le bot créé, dans la section « Bot », activez les intents privilégiés **SERVER MEMBERS INTENT** et **MESSAGE CONTENT INTENT**. L'intent « PRESENCE INTENT » n'est **pas** nécessaire. Si votre bot n'est pas vérifié, il suffit d'activer les boutons. Sinon, voici quelques ressources : [Discord FAQ](https://dis.gd/gwupdate), [Discord Support](https://dis.gd/contact).

Récupérez le token du bot (`DISCORD_TOKEN`) et l'ID de l'application (`DISCORD_APPLICATION_ID`).

### Invitation du bot

Lien d'invitation type : `https://discord.com/oauth2/authorize?client_id=INSERT_CLIENT_ID_HERE&permissions=8&scope=bot%20applications.commands`.

> Remplacez `INSERT_CLIENT_ID_HERE` par l'ID de votre application.

> `permissions=8` accorde au bot la permission administrateur. Vous pouvez affiner avec un [calculateur de permissions](https://discordapi.com/permissions.html). Le compte propriétaire du bot doit avoir l'[authentification à deux facteurs](https://support.discord.com/hc/fr/articles/219576828-Mise-en-place-de-l-authentification-%C3%A0-deux-facteurs) pour que le bot utilise Manage Channels, Manage Roles et Manage Messages. `/doctor` vérifie les permissions du bot sur le serveur.

### Bases de données

Le bot utilise **trois bases MariaDB/MySQL distinctes** sur le même serveur (MariaDB 10.4 minimum) :

| Base | Variable | Contenu |
| --- | --- | --- |
| UserBot | `DB_NAME_USERBOT` | Données propres au bot (rappels, mutes, giveaways, commandes perso, modèles, tâches planifiées, audit…) |
| Modération | `DB_NAME_MODERATION` | Historique partagé : `bans_logs`, `warnings_logs`, `demandes_logs` |
| URLs courtes | `DB_NAME_URLS_API` | Clés de l'API d'URLs courtes (table `keys`) |

Les bases de modération et d'URLs courtes sont partagées avec d'autres services et **ne sont pas gérées par ce dépôt**. Seule la base UserBot l'est, en version **6** :

- **Nouvelle installation** : importez [`config/BDD/userbot.sql`](config/BDD/userbot.sql) dans une base vide.
- **Mise à jour d'une base existante** (n'importe quelle version antérieure, y compris les anciennes tables v1) : exécutez la migration idempotente [`config/BDD/migrate.sql`](config/BDD/migrate.sql) (rejouable sans risque) :
  ```bash
  mariadb -u USER -p BASE_USERBOT \
    --init-command="SET @USERBOT_GUILD_ID='ID_DU_SERVEUR'" \
    < config/BDD/migrate.sql
  ```

> ⚠️ **`migrate.sql` supprime définitivement les tables `cf_profiles` et `guild_settings` ainsi que la colonne `custom_commands.aliases`** (les alias deviennent des lignes de `custom_command_triggers`). L'ancien bot (version JavaScript) cesse alors de fonctionner. N'exécutez donc la migration qu'au moment où vous passez au nouveau bot, et **faites une sauvegarde complète avant**.

> 🛑 **La migration s'arrête si deux commandes personnalisées se disputent un même déclencheur** (le nom de l'une est l'alias d'une autre, ou deux commandes ont le même alias). Avant, le bot répondait alors au hasard avec l'une ou l'autre. Désormais rien n'est tranché à votre place : la migration affiche la liste des conflits (`declencheur_en_conflit`, `commandes_concernees`) et n'écrit aucun déclencheur. Retirez l'alias en trop de la commande concernée, puis relancez. Exemple pour retirer l'alias `chaise` de la commande d'identifiant 71 :
> ```sql
> UPDATE custom_commands
> SET aliases = NULLIF(TRIM(BOTH ',' FROM REPLACE(CONCAT(',', REPLACE(aliases, ' ', ''), ','), ',chaise,', ',')), '')
> WHERE id = 71;
> ```
> Une fois migré, la base elle-même interdit qu'un même nom ou alias appartienne à deux commandes, et `/commands-admin` refuse un tel conflit en nommant le déclencheur concerné.
>
> Les conflits connus de la base de production sont déjà arbitrés dans [`config/BDD/arbitrages_v6.sql`](config/BDD/arbitrages_v6.sql) (décisions expliquées en tête du fichier, par exemple `!chaise` → commande `siege`). Exécutez-le **juste avant** `migrate.sql`, après la sauvegarde. Il est rejouable et ne fait rien sur une base déjà en v6.

> **Passage de l'ancien bot au nouveau sur un serveur Docker** : [`scripts/bascule_v6.sh`](scripts/bascule_v6.sh) enchaîne tout, depuis le dossier qui contient `docker/compose.yml` et `config/env/` : arrêt de l'ancien bot, sauvegarde des trois bases, arbitrage, `migrate.sql`, contrôles avant/après, compose et droits de `config/env`. Il s'arrête au premier écart, peut être relancé, et `bash bascule_v6.sh --rollback` revient à l'ancien bot avec la sauvegarde. Il reste ensuite à pousser le tag de version.

> Le bot refuse de démarrer si la version du schéma de la base UserBot (table `schema_migrations`) est inférieure à 6. Les anciens scripts sont conservés dans [`config/BDD/legacy`](config/BDD/legacy) pour l'historique uniquement.

### Configuration

Deux sources, validées au démarrage : le bot refuse de démarrer si l'une est invalide.

#### Variables d'environnement (`bot.env`)

Copiez [`config/env/bot.example.env`](config/env/bot.example.env) en `config/env/bot.env`.

| Variable | Défaut | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | obligatoire | [Token secret du bot](https://discordjs.guide/preparations/setting-up-a-bot-application.html#your-token) |
| `DB_HOST` | obligatoire | Serveur MariaDB/MySQL |
| `DB_USER` | obligatoire | Utilisateur de la base |
| `DB_PASS` | obligatoire | Mot de passe (peut être vide, mais la variable doit exister) |
| `DB_NAME_USERBOT` | obligatoire | Base du bot |
| `DB_NAME_MODERATION` | obligatoire | Base de modération (distincte des deux autres) |
| `DB_NAME_URLS_API` | obligatoire | Base des URLs courtes (distincte des deux autres) |
| `DB_PORT` | `3306` | Port de la base |
| `DB_POOL_SIZE` | `10` | Connexions par base (1 à 100) |
| `CONFIG_PATH` | `./config/env/config.json` | Chemin de `config.json` ; `banEmotesAtJoin.json` est lu dans le même dossier |
| `HEALTH_PORT` | `3000` | Port du serveur de healthcheck (`0` : port libre) |
| `SCHEDULER_INTERVAL_MS` | `10000` | Intervalle de traitement des tâches durables (100 minimum) |
| `LOG_LEVEL` | `info` | `debug`, `info`, `warn`, `error` ou `fatal` |
| `LOG_PRETTY` | `false` | `true` : logs lisibles plutôt que JSON |
| `AUDIT_RETENTION_DAYS` | `180` | Conservation du journal d'audit |
| `TASK_HISTORY_RETENTION_DAYS` | `90` | Conservation des tâches terminées et signalements traités |
| `DISCORD_APPLICATION_ID` | | ID de l'application, lu uniquement par `npm run commands:deploy` |
| `DISCORD_DEV_GUILD_ID` | | Serveur de test : le bot (et `npm run commands:deploy`) y publie les commandes au lieu de les rendre globales |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | | Adresse OTLP (par exemple `http://maple:4318`) : active l'envoi des traces, logs et métriques OpenTelemetry. Vide : rien n'est envoyé |
| `OTEL_EXPORTER_OTLP_HEADERS` | | En-têtes OTLP, par exemple `Authorization=Bearer <clé>` |
| `OTEL_SERVICE_NAME` | `userbot` | Nom du service dans les traces. Les autres variables `OTEL_*` standard (protocole, échantillonnage) sont lues par le SDK |

Avec OpenTelemetry, chaque évènement Discord (commande, bouton, message…) et chaque passage du scheduler donne une trace, avec ses requêtes SQL (mysql2), ses appels à l'API Discord (jetons d'interaction masqués) et les logs émis pendant le traitement. Une trace d'interaction porte la référence `userbot.correlation_id` affichée à l'utilisateur en cas d'erreur. Le bot doit être lancé avec `--import ./src/instrument.ts` (c'est le cas de `npm start` et de l'image Docker).

> Pour récupérer les identifiants Discord, il faut [activer le mode développeur](https://support.discord.com/hc/fr/articles/206346498-O%C3%B9-trouver-l-ID-de-mon-compte-utilisateur-serveur-message).

#### Configuration du serveur (`config.json`)

Copiez [`config/env/config.example.json`](config/env/config.example.json) en `config/env/config.json` et renseignez au minimum `guild.GUILD_ID`. Le fichier est édité à la main (redémarrage nécessaire) ; `/setup` ne le modifie pas, il enregistre une configuration complète en base qui le remplace tant qu'elle existe (`/setup reset` pour revenir au fichier). `guild.GUILD_ID` ne se règle que dans le fichier.

| Clé | Rôle |
| --- | --- |
| `timezone` | Fuseau horaire (IANA), `Europe/Paris` par défaut |
| `richPresenceText` | Texte de présence du bot (vide : aucun) |
| `guild.GUILD_ID` | ID du serveur (obligatoire) |
| `guild.TIMEOUT_JOIN` | Durée du rôle d'arrivée (`30m` par défaut, 1 minute minimum) |
| `guild.COMMANDS_PREFIX` | Préfixe des commandes personnalisées (`!` par défaut, 1 à 5 caractères) |
| `guild.channels.*` | `LEAVE_JOIN_CHANNEL_ID` (arrivées/départs), `REPORT_CHANNEL_ID` (signalements), `LOGS_MESSAGES_CHANNEL_ID`, `LOGS_BANS_CHANNEL_ID`, `LOGS_ROLES_CHANNEL_ID`, `MEDIATION_CHANNEL_ID`, `CONFIG_CHANNEL_ID`, `UPGRADE_CHANNEL_ID`, `BLABLA_CHANNEL_ID`, `BP_CHANNEL_ID` |
| `guild.roles.*` | `MEMBER_ROLE_ID`, `JOIN_ROLE_ID` (nouveau membre), `MUTED_ROLE_ID`, `STAFF_EDITEURS_ROLE_ID`, `MODO_ROLE_ID`, `CERTIF_ROLE_ID` |
| `guild.managers.*` | Listes d'IDs de salons : `VOICE_MANAGER_CHANNELS_IDS` (création de vocaux), `NOLOGS_MANAGER_CHANNELS_IDS` (sans logs de suppression), `NOTEXT_MANAGER_CHANNELS_IDS` (sans texte), `THREADS_MANAGER_CHANNELS_IDS` (fils automatiques) |

Les IDs sont des chaînes de 17 à 20 chiffres ; `null` ou `""` désactive l'élément. Les listes acceptent un tableau JSON ou des IDs séparés par des virgules (le bot les réécrit en tableau).

#### Bannissement par réaction (`banEmotesAtJoin.json`)

Placez le fichier dans le même dossier que `config.json` (modèle : [`banEmotesAtJoin.example.json`](config/env/banEmotesAtJoin.example.json)). C'est du JSON strict (sans commentaires) : une liste de paires `[réaction, raison]`. Il est relu au plus une fois par minute et son absence ou une erreur de format est signalée par `/doctor`.

```json
[
	["🔨", "Raison 1"],
	["123456789123456789", "Raison 2"]
]
```

La réaction est un émoji unicode ou l'ID d'un émoji personnalisé (écrire `\` avant l'émoji dans Discord pour l'obtenir : `\<:lul:719519281682972703>` donne l'ID `719519281682972703`). Les doublons sont ignorés (la première raison l'emporte).

#### Modèles de messages

Les messages privés de modération (`ban`, `warn`, `mute`, `unmute`, `ban_scam`), et les formulaires (`config`, `upgrade` et leurs précisions) se modifient avec `/form` (Markdown). Le schéma insère une valeur par défaut globale pour `ban_scam` (`guild_id = '0'`) : le modèle du serveur, s'il existe, l'emporte ; `/form delete` rétablit le défaut.

### Déploiement des commandes

Le bot publie lui-même ses commandes au démarrage, **seulement si elles diffèrent** de celles enregistrées chez Discord (une commande retirée du bot disparaît aussi de Discord). Rien à faire après une installation ou une mise à jour.

> Si `DISCORD_DEV_GUILD_ID` est renseigné, les commandes sont publiées sur ce serveur uniquement (instantané) ; sinon elles sont globales. Pour les publier sans démarrer le bot : `npm run commands:deploy` (a besoin de `DISCORD_TOKEN` et `DISCORD_APPLICATION_ID`).

## Lancement

La base de données doit être préparée au préalable (cf. [Bases de données](#bases-de-données)).

### Avec Node.js

1. Installez [Node.js](https://nodejs.org/fr) 24 ou plus récent (`node -v` pour vérifier).
2. Récupérez le code. _cf. [Télécharger le code](#download)_
3. `npm ci` (ou `npm ci --omit=dev` pour une installation sans les outils de développement).
4. Créez `config/env/bot.env`, `config/env/config.json` et `config/env/banEmotesAtJoin.json`. _cf. [Configuration](#configuration)_
5. `npm start` (les commandes slash sont publiées au démarrage). Le script charge `config/env/bot.env` s'il existe (`node --env-file-if-exists`) ; les variables déjà présentes dans l'environnement du processus peuvent donc suffire.

`Ctrl + C` (SIGINT) ou SIGTERM arrête proprement le bot (tâches stoppées, connexions fermées). Un gestionnaire comme [PM2](https://pm2.keymetrics.io) facilite le suivi du processus.

### Avec Docker

1. Installez [Docker](https://docs.docker.com/get-docker) et [Docker Compose](https://docs.docker.com/compose/install).
2. Préparez `config/env/bot.env`, `config/env/config.json` et `config/env/banEmotesAtJoin.json`, ainsi que [`docker/docker-compose.yml`](docker/docker-compose.yml) :
   ```
   .
   ├── config
   │   └── env
   │       ├── bot.env
   │       ├── config.json
   │       └── banEmotesAtJoin.json
   └── docker
       └── docker-compose.yml
   ```
3. `docker login registry.ctrl-f.info`, puis `docker compose -f ./docker/docker-compose.yml up -d` (ou `npm run docker:start`). Arrêt : `npm run docker:stop`.

- L'image est `registry.ctrl-f.info/ctrlfdocker/userbot`, publiée à chaque tag `vX.Y.Z` (qui crée aussi la [release GitHub](https://github.com/Association-CTRL-F/UserBot/releases)). Par défaut le compose utilise `latest` ; pour figer une version : `USERBOT_IMAGE=registry.ctrl-f.info/ctrlfdocker/userbot:26.12.1`.
- C'est une image **distroless** (Node 26, sans shell) qui tourne avec l'UID 1000, système de fichiers en lecture seule.
- Le dossier `config/env` est monté en lecture seule : il doit être **lisible par l'UID 1000**. `/setup` enregistre ses modifications en base.
- Le healthcheck interroge le port 3000 : `/health/live` (processus vivant) et `/health/ready` (Discord connecté, bases joignables, scheduler actif).
- Le container publie les commandes slash à son démarrage : aucun déploiement de commandes à faire à part.

## Développement

```bash
npm ci
npm test                 # typecheck + lint + tests unitaires + vérification Prettier (ce que lance la CI)
npm run typecheck        # tsc --noEmit
npm run lint             # ESLint
npm run test:unit        # node --test "src/**/*.spec.ts" "scripts/**/*.spec.ts"
node --test src/shared/parse_duration.spec.ts   # un seul fichier de tests
npm run format           # Prettier
npm run audit            # npm audit --audit-level=high
npm run docker:build     # construit l'image locale et la lance
```

Les tests qui touchent la base sont ignorés tant que les variables suivantes sont absentes. Ils exigent une base MariaDB 10.4 **jetable** (jamais celle de production) :

- `USERBOT_TEST_DATABASE_URL` : base vide où importer `config/BDD/userbot.sql`, par exemple `mysql://root@127.0.0.1:3406/userbot_test` ;
- `USERBOT_TEST_MODERATION_DATABASE_URL` : base contenant le jeu de test de modération `config/BDD/test/moderation_test.sql`.

La CI les exécute dans le job `database` (MariaDB 10.4, import de `userbot.sql`, `migrate.sql` rejoué deux fois).

### Architecture

```
src/
  main.ts            démarrage : env, config, bases, client, registre, health, login
  app/               client discord.js, registre explicite (registry.ts), routeur d'interactions, arrêt
  core/              config (Zod), database (Kysely), scheduler, logger, health, cache, download, audit
  shared/            helpers communs (durées, embeds, pagination, texte…)
  features/<domaine>/  une fonctionnalité = un dossier (commandes, repositories, logique pure, specs)
scripts/deploy_commands.ts
config/              schémas SQL, exemples de configuration, images
legacy/              ancien bot JavaScript, conservé jusqu'à la bascule
```

### Conventions

- TypeScript natif : syntaxe effaçable uniquement (pas d'`enum`), mode `strict`, pas de `any`, de `!` ni de `as` de contournement.
- Fichiers en `snake_case`, **un export nommé par fichier**, pas d'export `default`, pas de fichier « barrel ».
- Zod à chaque frontière : variables d'environnement, `config.json`, `banEmotesAtJoin.json`, réponses HTTP, JSON en base.
- Logique pure (sans discord.js) séparée et testée dans un `*.spec.ts` voisin.
- Textes affichés, logs et commentaires en français. Prettier : tabulations, sans point-virgule, guillemets simples.

### Ajouter une commande

1. Créez `src/features/<domaine>/<nom>_command.ts` avec `defineSlashCommand({ kind: 'slash', data, permission, execute })` (`permission: null` pour tout le monde, sinon un `PermissionFlagsBits.*`, qui active aussi l'audit). Pour un menu contextuel : `defineUserContextMenu` / `defineMessageContextMenu`.
2. Importez-la et ajoutez-la à `commands` dans [`src/app/registry.ts`](src/app/registry.ts) (de même pour les boutons, modales, menus de sélection et évènements).
3. `npm test`, puis redémarrez le bot : il publie la nouvelle commande.

L'état d'un composant s'encode dans son `customId` : `prefix:arg1:arg2` (100 caractères maximum, via `buildCustomId`).

### Ajouter une tâche planifiée

- **Tâche périodique** : un `ScheduledJob` (`name`, `everyMs`, `run`) ajouté à la liste `jobs` du `DurableScheduler` dans `src/main.ts`.
- **Tâche différée durable** (survit aux redémarrages, un nouvel essai avec délai croissant en cas d'échec) : ajoutez son type à `ScheduledTaskType`, écrivez un handler avec `defineScheduledTaskHandler` (payload validé par Zod), enregistrez-le dans `src/features/scheduled_tasks/scheduled_task_handlers.ts` et planifiez-la via `ScheduledTaskRepository`. N'utilisez pas `setTimeout` pour une échéance métier.

## Changements par rapport à l'ancien bot

À connaître pour les modérateurs :

- **Options plus précises** : `membre` est un sélecteur d'utilisateur, `id` un nombre, aux endroits où il fallait coller un ID. Les commandes doivent être redéployées.
- **`/cf` n'est plus truqué** et `/bans` (import d'anciens bans) disparaît.
- **Alertes** : un seul message privé par personne et par message, et le délai de chaque alerte est respecté ; un message qui n'est pas une commande ne bloque plus les alertes.
- **Citations** : le bot vérifie que l'auteur peut voir le salon cité (fils privés compris) ; pas de citation d'un salon NSFW vers un salon non NSFW.
- **Signalements unifiés** : menu et réaction 🚨 produisent le même rapport (un par message), mis à jour à chaque signaleur, supprimé au 4e ; le menu refuse l'auto-signalement.
- **Slowmode, rôle d'arrivée, ban par réaction durables** : leurs échéances sont en base et survivent aux redémarrages. Le ban par réaction contrôle la hiérarchie, et le DM n'est plus envoyé si le ban échoue.
- **Mutes** : l'historique est conservé, l'expiration est réessayée en cas d'échec, `/unmute` contrôle la hiérarchie et fonctionne même si le membre est parti. Le fil de médiation contient le membre et le modérateur.
- **Bans** : un modèle `ban` manquant n'empêche plus le ban ; la preuve est ré-envoyée dans le log ; un membre déjà banni est refusé. `/unban` supprime toujours les lignes `bans_logs` du membre, comme le fait le site de modération quand il accepte une demande de déban (le site lit l'état de ban sur Discord, `bans_logs` ne lui sert qu'à l'historique et à la date du dernier ban).
- **Anti-spam** : l'historique dure 10 minutes, un rapport n'est traité qu'une fois, le score et les raisons de détection sont enregistrés. Les messages **modifiés** sont aussi inspectés (un spammeur ne peut plus poster un texte anodin puis le modifier). Le rapport montre toutes les images différentes (réduites, galerie de 4 puis fil sous le rapport) et des motifs lisibles.
- **Timeout et ban** : tout ban (commande, bouton anti-spam, réaction) lève d'abord le timeout du membre, que Discord conserverait sinon après un déban.
- **Messages supprimés par le bot** (`/clean`, anti-spam, `hors_sujet`…) ne sont plus attribués à un modérateur dans les logs.
- **Commandes personnalisées** : alias gérés en base sans collision possible, contenu limité à 4000 caractères, 4 s de délai par commande et par membre.
- **Textes éditables** : le message de `ban_scam` vient des modèles (`/form`).
- **Pseudos** : un pseudo non conforme est corrigé une seule fois (au plus une fois par heure et par membre).
- **Retraits** : `/bvn`, `/faq` et `/rules` sont supprimés ; `pagination.djs` et la table `guild_settings` n'existent plus ; le fuseau horaire vient uniquement de `config.json`.

## Ressources

<details id='download'>
<summary><b>Télécharger le code de l'application sur votre machine</b></summary>

Vous pouvez télécharger le code de l'application sur votre machine

-   en [clonant le repository](https://docs.github.com/en/free-pro-team@latest/github/creating-cloning-and-archiving-repositories/cloning-a-repository)
-   ou en téléchargeant le code source

</details>

<details id='ci'>
<summary><b>Intégration et déploiement continus</b></summary>

- **CI** (push et pull request) : `quality` (typecheck, lint, tests unitaires, Prettier, `npm audit`), `container` (construction de l'image sans publication), `codeql`, et `database` (tous les tests contre un service MariaDB 10.4 : import de `userbot.sql`, `migrate.sql` rejoué deux fois, jeu de test de modération `config/BDD/test/moderation_test.sql`).
- **CD** (push d'un tag `vX.Y.Z`) : construit et publie l'image sur `registry.ctrl-f.info`, crée la release GitHub, puis déploie par SSH et attend que le healthcheck passe au vert.

</details>
