#!/usr/bin/env bash
# Bascule d'UserBot vers la refonte TypeScript (schéma de base v6).
#
# À lancer sur le serveur, depuis le dossier qui contient docker/compose.yml et config/env/ :
#   bash bascule_v6.sh              arrête l'ancien bot, sauvegarde, migre, contrôle, met à jour le compose
#   bash bascule_v6.sh --rollback   revient à l'ancien bot (v26.5.5) avec la dernière sauvegarde
#   ajouter --oui pour ne pas demander de confirmation
#
# Le script lit les accès à la base dans config/env/bot.env et passe par un conteneur mariadb
# éphémère branché sur le même réseau Docker que le bot. Il s'arrête au premier écart, avec un
# message qui dit quoi faire. Il peut être relancé : ce qui est déjà fait est sauté.
set -euo pipefail

REF="${USERBOT_REF:-master}"
RAW="https://raw.githubusercontent.com/Association-CTRL-F/UserBot/$REF"
COMPOSE="docker/compose.yml"
ENV_FILE="config/env/bot.env"
CONTAINER="UserBot"
IMAGE="registry.ctrl-f.info/ctrlfdocker/userbot"
OLD_TAG="26.5.5"
CLIENT_IMAGE="mariadb:10.4"
BACKUP_ROOT="backups"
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

# Valeur d'une variable de bot.env (dernière occurrence), sans exécuter le fichier.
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
	[ -f "$COMPOSE" ] || echec "$COMPOSE introuvable : lance le script depuis le dossier de déploiement."
	[ -f "$ENV_FILE" ] || echec "$ENV_FILE introuvable : lance le script depuis le dossier de déploiement."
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
	docker inspect "$CONTAINER" >/dev/null 2>&1 ||
		echec "Conteneur $CONTAINER introuvable : le script se sert de son réseau pour joindre la base."
	NETWORK="$(docker inspect "$CONTAINER" --format '{{range $name, $_ := .NetworkSettings.Networks}}{{$name}} {{end}}' | awk '{print $1}')"
	[ -n "$NETWORK" ] || echec "Réseau Docker du conteneur $CONTAINER introuvable."
	docker image inspect "$CLIENT_IMAGE" >/dev/null 2>&1 || docker pull -q "$CLIENT_IMAGE" >/dev/null
}

sql() {
	docker run --rm -i --network "$NETWORK" -e MYSQL_PWD="$DB_PASS" "$CLIENT_IMAGE" \
		mysql -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" "$@"
}

dump() {
	docker run --rm --network "$NETWORK" -e MYSQL_PWD="$DB_PASS" "$CLIENT_IMAGE" \
		mysqldump -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" \
		--single-transaction --routines --triggers --databases "$1"
}

version_schema() {
	sql -N -B "$DB_USERBOT" -e "SELECT COALESCE(MAX(version), 0) FROM schema_migrations;"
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

valeur() { awk -v key="$2" -F '\t' '$1 == key { print $2 }' "$1"; }

verifier_controles() {
	local avant="$1" apres="$2" key ecarts="" diff_cmd diff_tpl chaise_avant chaise_apres
	[ "$(valeur "$apres" version)" = "6" ] || ecarts+=" version=$(valeur "$apres" version)"
	for key in user_alerts poll_votes reminders giveaways giveaway_winners moderation_mutes \
		spam_reports temporary_voice_channels audit_events total_utilisations utilisations_siege_chaise; do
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

bloc_compose_ok() { grep -q '/usr/src/app/config/env:rw' "$COMPOSE"; }

# Le compose est remplacé automatiquement s'il ne contient que le service userbot, sans réseau
# ni ports particuliers ; sinon l'utilisateur modifie le service à la main.
compose_remplacable() {
	local services config
	services="$(docker compose -f "$COMPOSE" config --services 2>/dev/null)" || return 1
	[ "$services" = "userbot" ] || return 1
	config="$(docker compose -f "$COMPOSE" config 2>/dev/null)" || return 1
	! grep -qE '^\s+(network_mode|extra_hosts|ports|external):' <<<"$config" || return 1
	[[ "$NETWORK" == *_default ]]
}

donner_config_a_uid_1000() {
	if chown -R 1000:1000 config/env 2>/dev/null || sudo -n chown -R 1000:1000 config/env 2>/dev/null; then
		ok "config/env appartient à l'UID 1000 (/setup peut réécrire config.json)"
	else
		attention "chown impossible sans droits : lance « sudo chown -R 1000:1000 config/env »."
	fi
}

bascule() {
	etape "1/8 Vérifications (rien n'est modifié)"
	charger_acces_bdd
	sql -N -e "SELECT 1;" >/dev/null || echec "Connexion à la base impossible avec les accès de $ENV_FILE (hôte $DB_HOST)."
	local version
	version="$(version_schema)"
	ok "base $DB_USERBOT joignable via le réseau $NETWORK, schéma v$version"

	local stamp work
	stamp="$(date +%Y%m%d-%H%M%S)"
	work="$BACKUP_ROOT/bascule-$stamp"
	mkdir -p "$work"
	local file
	for file in config/BDD/arbitrages_v6.sql config/BDD/migrate.sql docker/docker-compose.yml; do
		curl -fsSL "$RAW/$file" -o "$work/$(basename "$file")" || echec "Téléchargement impossible : $RAW/$file"
	done
	grep -q 'ub_migrate_v6' "$work/migrate.sql" || echec "migrate.sql téléchargé ne contient pas la migration v6 (branche $REF ?)."
	ok "scripts téléchargés depuis la branche $REF dans $work"

	if [ "$version" -ge 6 ]; then
		ok "base déjà en v6 : arrêt, sauvegarde et migration sautés"
	else
		confirmer "La bascule va ARRÊTER le bot $CONTAINER puis migrer la base $DB_USERBOT. Continuer ?"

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
		cp config/env/config.json "$work/config.json"
		printf '%s\n' "$work" >"$LAST_FILE"
		ok "compose et config.json copiés ; dossier de sauvegarde noté dans $LAST_FILE"

		etape "4/8 Contrôles avant"
		sql -N -B "$DB_USERBOT" -e "$CONTROLES" >"$work/avant.txt"
		ok "$(tr '\t\n' '=,' <"$work/avant.txt")"

		etape "5/8 Arbitrage chaise → siege"
		if ! sql -t "$DB_USERBOT" <"$work/arbitrages_v6.sql" >"$work/arbitrage.log" 2>&1; then
			cat "$work/arbitrage.log"
			echec "L'arbitrage a échoué (base non migrée). Le bot reste arrêté. Pour le relancer : bash $0 --rollback"
		fi
		cat "$work/arbitrage.log"

		etape "6/8 Migration v6"
		if ! sql -t "$DB_USERBOT" <"$work/migrate.sql" >"$work/migrate.log" 2>&1; then
			tail -n 30 "$work/migrate.log"
			echec "La migration s'est arrêtée (détail dans $work/migrate.log). Le bot reste arrêté.
   Conflit de déclencheurs listé ci-dessus : envoie-le pour arbitrage.
   Pour relancer l'ancien bot tout de suite : bash $0 --rollback"
		fi
		tail -n 5 "$work/migrate.log"

		etape "7/8 Contrôles après"
		sql -N -B "$DB_USERBOT" -e "$CONTROLES" >"$work/apres.txt"
		local ecarts
		ecarts="$(verifier_controles "$work/avant.txt" "$work/apres.txt")"
		if [ -n "$ecarts" ]; then
			diff "$work/avant.txt" "$work/apres.txt" || true
			echec "Écart non prévu sur :$ecarts. Le bot reste arrêté. Pour revenir à l'ancien bot : bash $0 --rollback"
		fi
		ok "seuls les écarts prévus (v6, chaise fusionnée dans siege, modèle ban_scam), total des utilisations inchangé"
	fi

	etape "8/8 Compose du serveur"
	if bloc_compose_ok; then
		ok "$COMPOSE monte déjà config/env en lecture-écriture"
	elif compose_remplacable; then
		cp "$COMPOSE" "$work/compose.yml.avant-remplacement"
		cp "$work/docker-compose.yml" "$COMPOSE"
		docker compose -f "$COMPOSE" config --quiet || echec "Le nouveau compose est invalide ; l'ancien est dans $work."
		ok "$COMPOSE remplacé par docker/docker-compose.yml du dépôt"
	else
		printf '   Le compose contient d autres services ou un réseau particulier : remplace à la main\n'
		printf '   le service userbot par celui de %s, puis relance ce script.\n' "$work/docker-compose.yml"
		echec "Compose à modifier à la main (la base est prête, le bot reste arrêté)."
	fi
	donner_config_a_uid_1000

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
	cp "$work/config.json" config/env/config.json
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
