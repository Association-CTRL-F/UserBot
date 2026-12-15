#!/usr/bin/env bash
# Bascule d'UserBot vers la refonte TypeScript (schéma de base v6).
#
# Adapté au déploiement infra-backup du VPS CTRL-F :
#   compose    /home/ctrlf/docker/compose.yml
#   env        /home/ctrlf/docker/userbot/env
#   config     /containers/userbot/config/env/config.json
#   conteneur  userbot
#
# À lancer sur le serveur :
#   bash bascule_v6.sh              arrête l'ancien bot, sauvegarde, migre, contrôle
#   bash bascule_v6.sh --rollback   revient à l'ancien bot (v26.5.5) avec la dernière sauvegarde
#   ajouter --oui pour ne pas demander de confirmation
#
# Le script lit les accès à la base dans l'env userbot et passe par un conteneur mariadb
# éphémère branché sur le même réseau Docker que le bot. Il s'arrête au premier écart, avec un
# message qui dit quoi faire. Il peut être relancé : ce qui est déjà fait est sauté.
set -euo pipefail

REF="${USERBOT_REF:-master}"
RAW="https://raw.githubusercontent.com/Association-CTRL-F/UserBot/$REF"
COMPOSE="${USERBOT_COMPOSE:-/home/ctrlf/docker/compose.yml}"
ENV_FILE="${USERBOT_ENV_FILE:-/home/ctrlf/docker/userbot/env}"
CONFIG_JSON="${USERBOT_CONFIG_JSON:-/containers/userbot/config/env/config.json}"
CONTAINER="${USERBOT_CONTAINER:-userbot}"
IMAGE="registry.ctrl-f.info/ctrlfdocker/userbot"
OLD_TAG="26.5.5"
CLIENT_IMAGE="mariadb:latest"
BACKUP_ROOT="${USERBOT_BACKUP_ROOT:-/home/ctrlf/backups}"
LAST_FILE="$BACKUP_ROOT/derniere-bascule"

MODE="bascule"
ASSUME_YES="non"
for arg in "$@"; do
	case "$arg" in
	--rollback) MODE="rollback" ;;
	--oui) ASSUME_YES="oui" ;;
	*) printf 'Option inconnue : %s\n' "$arg" >&2 && exit 2 ;;
	esac
done

etape() { printf '\n== %s\n' "$*"; }
ok() { printf '   ok : %s\n' "$*"; }
attention() { printf '   ATTENTION : %s\n' "$*"; }
echec() {
	printf '\n!! %s\n' "$*" >&2
	exit 1
}

confirmer() {
	[ "$ASSUME_YES" = "oui" ] && return 0
	local reponse
	read -r -p "$1 [o/N] " reponse
	[ "$reponse" = "o" ] || [ "$reponse" = "O" ] || echec "Annulé : rien n'a été modifié par cette étape."
}

# Valeur d'une variable de l'env userbot (dernière occurrence), sans exécuter le fichier.
env_value() {
	local line value
	line="$(grep -E "^$1=" "$ENV_FILE" | tail -n 1 || true)"
	value="${line#*=}"
	value="${value%$'\r'}"
	if [[ "$value" =~ ^\"(.*)\"$ ]] || [[ "$value" =~ ^\'(.*)\'$ ]]; then
		value="${BASH_REMATCH[1]}"
	fi
	printf '%s' "$value"
}

charger_acces_bdd() {
	[ -f "$COMPOSE" ] || echec "$COMPOSE introuvable."
	[ -f "$ENV_FILE" ] || echec "$ENV_FILE introuvable."
	[ -f "$CONFIG_JSON" ] || echec "$CONFIG_JSON introuvable."
	DB_HOST="$(env_value DB_HOST)"
	DB_PORT="$(env_value DB_PORT)"
	DB_PORT="${DB_PORT:-3306}"
	DB_USER="$(env_value DB_USER)"
	DB_PASS="$(env_value DB_PASS)"
	DB_USERBOT="$(env_value DB_NAME_USERBOT)"
	DB_MODERATION="$(env_value DB_NAME_MODERATION)"
	DB_URLS="$(env_value DB_NAME_URLS_API)"
	for name in DB_HOST DB_USER DB_USERBOT DB_MODERATION DB_URLS; do
		[ -n "${!name}" ] || echec "Variable manquante dans $ENV_FILE pour $name."
	done
	GUILD_ID="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["guild"]["GUILD_ID"])' "$CONFIG_JSON" 2>/dev/null || true)"
	[[ "$GUILD_ID" =~ ^[0-9]{17,20}$ ]] ||
		echec "Impossible de lire guild.GUILD_ID dans $CONFIG_JSON."
	docker inspect "$CONTAINER" >/dev/null 2>&1 ||
		echec "Conteneur $CONTAINER introuvable : le script se sert de son réseau pour joindre la base."
	NETWORK="$(docker inspect "$CONTAINER" --format '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}' | awk '{print $1}')"
	[ -n "$NETWORK" ] || echec "Réseau Docker du conteneur $CONTAINER introuvable."
	docker image inspect "$CLIENT_IMAGE" >/dev/null 2>&1 || docker pull -q "$CLIENT_IMAGE" >/dev/null
}

sql() {
	docker run --rm -i --network "$NETWORK" -e MYSQL_PWD="$DB_PASS" "$CLIENT_IMAGE" \
		mariadb -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$@"
}

dump() {
	docker run --rm --network "$NETWORK" -e MYSQL_PWD="$DB_PASS" "$CLIENT_IMAGE" \
		mariadb-dump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
		--single-transaction --routines --triggers --databases "$1"
}

table_exists() {
	local db="$1" table="$2"
	[ "$(sql -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$db' AND table_name = '$table'")" = "1" ]
}

version_schema() {
	if table_exists "$DB_USERBOT" schema_migrations; then
		sql -N -B "$DB_USERBOT" -e "SELECT COALESCE(MAX(version), 0) FROM schema_migrations;"
	else
		printf '0'
	fi
}

# Compteurs comparés avant/après : une ligne « clé<TAB>valeur » par contrôle.
CONTROLES="SELECT 'version', COALESCE(MAX(version), 0) FROM schema_migrations
UNION ALL SELECT 'custom_commands', COUNT(*) FROM custom_commands
UNION ALL SELECT 'message_templates', COUNT(*) FROM message_templates
UNION ALL SELECT 'user_alerts', COUNT(*) FROM user_alerts
UNION ALL SELECT 'poll_votes', COUNT(*) FROM poll_votes
UNION ALL SELECT 'reminders', COUNT(*) FROM reminders
UNION ALL SELECT 'giveaways', COUNT(*) FROM giveaways
UNION ALL SELECT 'giveaway_winners', COUNT(*) FROM giveaway_winners
UNION ALL SELECT 'moderation_mutes', COUNT(*) FROM moderation_mutes
UNION ALL SELECT 'spam_reports', COUNT(*) FROM spam_reports
UNION ALL SELECT 'temporary_voice_channels', COUNT(*) FROM temporary_voice_channels
UNION ALL SELECT 'audit_events', COUNT(*) FROM audit_events
UNION ALL SELECT 'total_utilisations', COALESCE(SUM(use_count), 0) FROM custom_commands
UNION ALL SELECT 'chaise', COUNT(*) FROM custom_commands WHERE command_name = 'chaise'
UNION ALL SELECT 'utilisations_siege_chaise', COALESCE(SUM(use_count), 0) FROM custom_commands WHERE command_name IN ('chaise', 'siege');"

# Même chose pour une base encore au schéma historique (avant v5).
CONTROLES_LEGACY="SELECT 'version', 0
UNION ALL SELECT 'custom_commands', COUNT(*) FROM commands
UNION ALL SELECT 'message_templates', COUNT(*) FROM forms
UNION ALL SELECT 'user_alerts', COUNT(*) FROM alerts
UNION ALL SELECT 'poll_votes', COUNT(*) FROM votes
UNION ALL SELECT 'reminders', COUNT(*) FROM reminders
UNION ALL SELECT 'giveaways', COUNT(*) FROM giveaways
UNION ALL SELECT 'giveaway_winners', 0
UNION ALL SELECT 'moderation_mutes', COUNT(*) FROM mute
UNION ALL SELECT 'spam_reports', COUNT(*) FROM spam_reports
UNION ALL SELECT 'temporary_voice_channels', COUNT(*) FROM vocal
UNION ALL SELECT 'audit_events', 0
UNION ALL SELECT 'total_utilisations', COALESCE(SUM(numberOfUses), 0) FROM commands
UNION ALL SELECT 'chaise', COUNT(*) FROM commands WHERE LOWER(TRIM(name)) = 'chaise'
UNION ALL SELECT 'utilisations_siege_chaise', COALESCE(SUM(numberOfUses), 0) FROM commands WHERE LOWER(TRIM(name)) IN ('chaise', 'siege');"

valeur() { awk -v key="$2" -F '\t' '$1 == key { print $2 }' "$1"; }

verifier_controles() {
	local avant="$1" apres="$2" mode="$3" key ecarts="" diff_cmd diff_tpl chaise_avant chaise_apres
	[ "$(valeur "$apres" version)" = "6" ] || ecarts+=" version=$(valeur "$apres" version)"
	for key in user_alerts poll_votes reminders giveaways giveaway_winners moderation_mutes \
		spam_reports temporary_voice_channels audit_events total_utilisations utilisations_siege_chaise; do
		if [ "$key" = "audit_events" ] && [ "$mode" = "legacy" ]; then
			# La migration depuis le schéma historique ajoute une trace
			# "database_migration_completed" dans audit_events.
			[ "$(valeur "$apres" audit_events)" = "1" ] || ecarts+=" audit_events"
			continue
		fi
		[ "$(valeur "$avant" "$key")" = "$(valeur "$apres" "$key")" ] || ecarts+=" $key"
	done
	chaise_avant="$(valeur "$avant" chaise)"
	chaise_apres="$(valeur "$apres" chaise)"
	diff_cmd=$(($(valeur "$avant" custom_commands) - $(valeur "$apres" custom_commands)))
	if [ "$diff_cmd" -ne $((chaise_avant - chaise_apres)) ] || [ "$diff_cmd" -lt 0 ] || [ "$diff_cmd" -gt 1 ]; then
		ecarts+=" custom_commands"
	fi
	diff_tpl=$(($(valeur "$apres" message_templates) - $(valeur "$avant" message_templates)))
	{ [ "$diff_tpl" -eq 0 ] || [ "$diff_tpl" -eq 1 ]; } || ecarts+=" message_templates"
	printf '%s' "$ecarts"
}

compose_userbot_ok() {
	docker compose -f "$COMPOSE" config --services 2>/dev/null | grep -qx userbot
}

donner_config_a_uid_1000() {
	local dir owner
	dir="$(dirname "$CONFIG_JSON")"
	owner="$(stat -c %u "$CONFIG_JSON" 2>/dev/null || echo '')"
	if [ "$owner" = "1000" ]; then
		ok "$CONFIG_JSON appartient déjà à l'UID 1000"
		return
	fi
	if chown 1000:1000 "$CONFIG_JSON" 2>/dev/null || sudo -n chown 1000:1000 "$CONFIG_JSON" 2>/dev/null; then
		ok "$CONFIG_JSON appartient maintenant à l'UID 1000"
	else
		attention "chown impossible sans droits : lance « sudo chown 1000:1000 $CONFIG_JSON »."
	fi
	owner="$(stat -c %u "$dir" 2>/dev/null || echo '')"
	if [ "$owner" != "1000" ]; then
		attention "Le dossier $dir n'appartient pas à l'UID 1000 (lecture/écriture de config.json)."
	fi
}

bascule() {
	etape "1/8 Vérifications (rien n'est modifié)"
	charger_acces_bdd
	sql -N -e "SELECT 1;" >/dev/null || echec "Connexion à la base impossible avec les accès de $ENV_FILE (hôte $DB_HOST)."
	local version mode="v5" doublons_alertes="0"
	version="$(version_schema)"
	if [ "$version" -eq 0 ] && ! table_exists "$DB_USERBOT" custom_commands; then
		mode="legacy"
		table_exists "$DB_USERBOT" commands || echec "Schéma legacy non reconnu (table commands absente dans $DB_USERBOT)."
		doublons_alertes="$(sql -N -B "$DB_USERBOT" -e "SELECT COALESCE(SUM(c - 1), 0) FROM (SELECT COUNT(*) AS c FROM alerts GROUP BY discordID, CAST(LEFT(text, 255) AS BINARY) HAVING COUNT(*) > 1) AS d;")"
	fi
	ok "base $DB_USERBOT joignable via le réseau $NETWORK, schéma v$version${mode:+ ($mode)}"
	if [ "$doublons_alertes" != "0" ]; then
		attention "$doublons_alertes doublon(s) dans alerts (même discordID et même texte) : le nouveau schéma impose l'unicité."
	fi

	local stamp work
	stamp="$(date +%Y%m%d-%H%M%S)"
	work="$BACKUP_ROOT/bascule-$stamp"
	mkdir -p "$work"
	local file
	for file in config/BDD/arbitrages_v6.sql config/BDD/migrate.sql; do
		curl -fsSL "$RAW/$file" -o "$work/$(basename "$file")" || echec "Téléchargement impossible : $RAW/$file"
	done
	grep -q 'ub_migrate_v6' "$work/migrate.sql" || echec "migrate.sql téléchargé ne contient pas la migration v6 (branche $REF ?)."
	ok "scripts téléchargés depuis la branche $REF dans $work"

	if [ "$version" -ge 6 ]; then
		ok "base déjà en v6 : arrêt, sauvegarde et migration sautés"
	else
		local question="La bascule va ARRÊTER le bot $CONTAINER puis migrer la base $DB_USERBOT."
		if [ "$doublons_alertes" != "0" ]; then
			question="$question $doublons_alertes doublon(s) d'alertes identiques seront supprimés (l'id le plus petit est conservé)."
		fi
		confirmer "$question Continuer ?"

		etape "2/8 Arrêt de l'ancien bot"
		docker compose -f "$COMPOSE" stop userbot
		[ -z "$(docker ps -q --filter "name=^${CONTAINER}$")" ] || echec "Le conteneur $CONTAINER tourne encore."
		ok "$CONTAINER arrêté"

		etape "3/8 Sauvegarde"
		local db
		for db in "$DB_USERBOT" "$DB_MODERATION" "$DB_URLS"; do
			dump "$db" >"$work/$db.sql"
			tail -n 1 "$work/$db.sql" | grep -q '^-- Dump completed' || echec "Sauvegarde de $db incomplète ($work/$db.sql). Rien n'a été migré."
			ok "$db → $work/$db.sql ($(du -h "$work/$db.sql" | cut -f1))"
		done
		cp "$COMPOSE" "$work/compose.yml"
		cp "$CONFIG_JSON" "$work/config.json"
		printf '%s\n' "$work" >"$LAST_FILE"
		ok "compose et config.json copiés ; dossier de sauvegarde noté dans $LAST_FILE"

		etape "4/8 Arbitrages et contrôles avant"
		if [ "$mode" = "legacy" ] && [ "$doublons_alertes" != "0" ]; then
			sql -t "$DB_USERBOT" -e "SELECT discordID, LEFT(MIN(text), 120) AS text, COUNT(*) AS occurrences, GROUP_CONCAT(id ORDER BY id) AS ids FROM alerts GROUP BY discordID, CAST(LEFT(text, 255) AS BINARY) HAVING COUNT(*) > 1;"
			sql -t "$DB_USERBOT" -e "DELETE a FROM alerts a JOIN alerts b ON b.discordID = a.discordID AND CAST(LEFT(b.text, 255) AS BINARY) = CAST(LEFT(a.text, 255) AS BINARY) AND b.id < a.id;"
			ok "doublons d'alertes supprimés (l'id le plus petit est conservé)"
		fi
		if [ "$mode" = "legacy" ]; then
			sql -N -B "$DB_USERBOT" -e "$CONTROLES_LEGACY" >"$work/avant.txt"
		else
			sql -N -B "$DB_USERBOT" -e "$CONTROLES" >"$work/avant.txt"
		fi
		ok "$(tr '\t\n' '=,' <"$work/avant.txt")"

		etape "5/8 Arbitrage et migration v6"
		run_migrate() {
			{
				printf "SET @USERBOT_GUILD_ID='%s';\n" "$GUILD_ID"
				cat "$work/migrate.sql"
			} | sql -t "$DB_USERBOT" >"$work/migrate.log" 2>&1
		}
		run_arbitrages() {
			sql -t "$DB_USERBOT" <"$work/arbitrages_v6.sql" >"$work/arbitrage.log" 2>&1
		}
		if table_exists "$DB_USERBOT" custom_commands; then
			if ! run_arbitrages; then
				cat "$work/arbitrage.log"
				echec "L'arbitrage a échoué (base non migrée). Le bot reste arrêté. Pour le relancer : bash $0 --rollback"
			fi
			cat "$work/arbitrage.log"
		fi
		if ! run_migrate; then
			if table_exists "$DB_USERBOT" custom_commands && table_exists "$DB_USERBOT" schema_migrations; then
				attention "La migration v6 s'est arrêtée (probable conflit de déclencheurs) ; application des arbitrages puis nouvel essai."
				if ! run_arbitrages; then
					cat "$work/arbitrage.log"
					tail -n 30 "$work/migrate.log"
					echec "L'arbitrage a échoué (base non migrée). Le bot reste arrêté. Pour le relancer : bash $0 --rollback"
				fi
				cat "$work/arbitrage.log"
				if ! run_migrate; then
					tail -n 30 "$work/migrate.log"
					echec "La migration s'est arrêtée (détail dans $work/migrate.log). Le bot reste arrêté.
   Pour relancer l'ancien bot tout de suite : bash $0 --rollback"
				fi
			else
				tail -n 30 "$work/migrate.log"
				echec "La migration s'est arrêtée (détail dans $work/migrate.log). Le bot reste arrêté.
   Pour relancer l'ancien bot tout de suite : bash $0 --rollback"
			fi
		fi
		tail -n 5 "$work/migrate.log"

		etape "6/8 Contrôles après"
		sql -N -B "$DB_USERBOT" -e "$CONTROLES" >"$work/apres.txt"
		local ecarts
		ecarts="$(verifier_controles "$work/avant.txt" "$work/apres.txt" "$mode")"
		if [ -n "$ecarts" ]; then
			diff "$work/avant.txt" "$work/apres.txt" || true
			echec "Écart non prévu sur :$ecarts. Le bot reste arrêté. Pour revenir à l'ancien bot : bash $0 --rollback"
		fi
		ok "seuls les écarts prévus (v6, chaise fusionnée dans siege, modèle ban_scam), total des utilisations inchangé"
	fi

	etape "7/8 Vérifications du déploiement"
	compose_userbot_ok || echec "Le service userbot est introuvable dans $COMPOSE."
	ok "service userbot présent dans $COMPOSE"
	donner_config_a_uid_1000
	attention "config.json est monté fichier par fichier : la réécriture atomique par /setup (renommage) échouera ; modifie-le côté hôte si besoin."

	etape "8/8 Prêt"
	printf '\nPrêt. Pousse maintenant le tag de version (git push origin vAA.MM.N) : la CD déploie le nouveau bot.\n'
	printf 'En cas de problème : bash %s --rollback\n' "$0"
}

rollback() {
	etape "Retour à l'ancien bot ($OLD_TAG)"
	charger_acces_bdd
	[ -f "$LAST_FILE" ] || echec "Aucune bascule enregistrée ($LAST_FILE absent)."
	local work
	work="$(cat "$LAST_FILE")"
	for file in "$work/$DB_USERBOT.sql" "$work/compose.yml" "$work/config.json"; do
		[ -f "$file" ] || echec "Sauvegarde incomplète : $file absent."
	done
	ok "sauvegarde utilisée : $work"
	confirmer "La base $DB_USERBOT va être REMPLACÉE par la sauvegarde (les données écrites depuis la bascule y seront perdues). Continuer ?"

	docker logs "$CONTAINER" >"$work/userbot-nouveau.log" 2>&1 || true
	docker compose -f "$COMPOSE" stop userbot || true
	ok "logs du nouveau bot gardés dans $work/userbot-nouveau.log"

	sql -e "DROP DATABASE IF EXISTS \`$DB_USERBOT\`;"
	sql <"$work/$DB_USERBOT.sql"
	ok "base $DB_USERBOT restaurée (schéma v$(version_schema))"

	cp "$work/compose.yml" "$COMPOSE"
	cp "$work/config.json" "$CONFIG_JSON"
	# « latest » désigne désormais le nouveau bot : on épingle l'ancienne version.
	sed -i "s#$IMAGE:latest#$IMAGE:$OLD_TAG#" "$COMPOSE"
	docker image inspect "$IMAGE:$OLD_TAG" >/dev/null 2>&1 || docker pull -q "$IMAGE:$OLD_TAG" >/dev/null ||
		echec "Image $IMAGE:$OLD_TAG introuvable. « docker images $IMAGE » donne l'ID de l'ancienne image, à mettre dans $COMPOSE."
	docker compose -f "$COMPOSE" up -d userbot
	ok "ancien bot relancé avec $IMAGE:$OLD_TAG ; il republie lui-même ses commandes"
	printf '\nRetour arrière terminé. Avant une nouvelle bascule, remets « :latest » dans %s.\n' "$COMPOSE"
}

if [ "$MODE" = "rollback" ]; then
	rollback
else
	bascule
fi
