-- ============================================================================
-- USERBOT - MIGRATION SQL COMPLETE ET FINALE
-- Compatible MariaDB 10.4+
--
-- Objectif :
--   1. Detecter et renommer uniquement les anciennes tables UserBot.
--   2. Creer ou remettre en conformite le schema final.
--   3. Migrer toutes les donnees de facon rejouable.
--   4. Valider les donnees avant tout nettoyage.
--   5. Supprimer les anciennes tables et vues uniquement apres validation.
--
-- Perimetre strict : la base selectionnee uniquement.
-- Les bases `moderation` et `urls_api` ne sont jamais lues ni modifiees.
--
-- Utilisation :
--   mariadb -u USER -p BASE_USERBOT \
--     --init-command="SET @USERBOT_GUILD_ID='1494802527567478824'" \
--     < config/BDD/migrate.sql
--
-- Ou depuis MariaDB :
--   USE userbot;
--   SET @USERBOT_GUILD_ID = '1494802527567478824';
--   SOURCE config/BDD/migrate.sql;
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- Valeur par defaut correspondant au serveur present dans le dump fourni.
-- Elle peut etre surchargee avant l'execution du fichier.
SET @USERBOT_GUILD_ID = COALESCE(NULLIF(TRIM(@USERBOT_GUILD_ID), ''), '1494802527567478824');
SET @UB_PREVIOUS_SQL_NOTES = @@SESSION.sql_notes;
SET SESSION sql_notes = 0;

DELIMITER $$

CREATE OR REPLACE PROCEDURE ub_assert_target_database()
BEGIN
    IF DATABASE() IS NULL OR DATABASE() = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Aucune base selectionnee. Executez USE userbot avant ce script.';
    END IF;

    IF LOWER(DATABASE()) IN ('moderation', 'urls_api') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Base interdite : ce script doit uniquement etre execute dans la base UserBot.';
    END IF;

    IF @USERBOT_GUILD_ID NOT REGEXP '^[0-9]{17,20}$' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'USERBOT_GUILD_ID invalide : un identifiant Discord de 17 a 20 chiffres est attendu.';
    END IF;
END$$

CALL ub_assert_target_database()$$
DROP PROCEDURE ub_assert_target_database$$

-- Supprime seulement les anciennes vues de compatibilite. Une table portant le
-- meme nom n'est jamais supprimee par cette procedure.
CREATE OR REPLACE PROCEDURE ub_drop_view_if_present(IN p_name VARCHAR(64))
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_name = p_name
          AND table_type = 'VIEW'
    ) THEN
        SET @ub_sql = CONCAT('DROP VIEW `', REPLACE(p_name, '`', '``'), '`');
        PREPARE ub_statement FROM @ub_sql;
        EXECUTE ub_statement;
        DEALLOCATE PREPARE ub_statement;
    END IF;
END$$

CALL ub_drop_view_if_present('alerts')$$
CALL ub_drop_view_if_present('cf')$$
CALL ub_drop_view_if_present('commands')$$
CALL ub_drop_view_if_present('forms')$$
CALL ub_drop_view_if_present('mute')$$
CALL ub_drop_view_if_present('vocal')$$
CALL ub_drop_view_if_present('votes')$$
CALL ub_drop_view_if_present('keys')$$
CALL ub_drop_view_if_present('moderation_cases')$$
CALL ub_drop_view_if_present('affiliate_keys')$$
CALL ub_drop_view_if_present('bans_logs')$$
CALL ub_drop_view_if_present('warnings_logs')$$
CALL ub_drop_view_if_present('demandes_logs')$$
DROP PROCEDURE ub_drop_view_if_present$$

-- Renomme une table uniquement si elle contient une colonne caracteristique de
-- l'ancien schema. Cette verification rend le script totalement rejouable et
-- empeche de renommer une nouvelle table lors d'une seconde execution.
CREATE OR REPLACE PROCEDURE ub_rename_old_table(
    IN p_old_name VARCHAR(64),
    IN p_legacy_name VARCHAR(64),
    IN p_signature_column VARCHAR(64)
)
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_name = p_old_name
          AND table_type = 'BASE TABLE'
    ) AND EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = p_old_name
          AND column_name = p_signature_column
    ) THEN
        IF EXISTS (
            SELECT 1
            FROM information_schema.tables
            WHERE table_schema = DATABASE()
              AND table_name = p_legacy_name
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Une table source et sa table legacy existent simultanement. Verifiez la base avant de continuer.';
        END IF;

        SET @ub_sql = CONCAT(
            'RENAME TABLE `', REPLACE(p_old_name, '`', '``'),
            '` TO `', REPLACE(p_legacy_name, '`', '``'), '`'
        );
        PREPARE ub_statement FROM @ub_sql;
        EXECUTE ub_statement;
        DEALLOCATE PREPARE ub_statement;
    END IF;
END$$

CALL ub_rename_old_table('alerts',    'legacy_alerts',    'discordID')$$
CALL ub_rename_old_table('cf',        'legacy_cf',        'pseudo')$$
CALL ub_rename_old_table('commands',  'legacy_commands',  'textLinkButton')$$
CALL ub_rename_old_table('forms',     'legacy_forms',     'name')$$
CALL ub_rename_old_table('giveaways', 'legacy_giveaways', 'winnersCount')$$
CALL ub_rename_old_table('mute',      'legacy_mute',      'discordID')$$
CALL ub_rename_old_table('reminders', 'legacy_reminders', 'timeoutId')$$
CALL ub_rename_old_table('vocal',     'legacy_vocal',     'channelId')$$
CALL ub_rename_old_table('votes',     'legacy_votes',     'memberId')$$
DROP PROCEDURE ub_rename_old_table$$

-- spam_reports conserve les memes noms de colonnes entre les deux versions.
-- La colonne score, absente de l'ancien schema, permet de les distinguer.
CREATE OR REPLACE PROCEDURE ub_rename_old_spam_reports()
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_name = 'spam_reports'
          AND table_type = 'BASE TABLE'
    ) AND NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'spam_reports'
          AND column_name = 'score'
    ) THEN
        IF EXISTS (
            SELECT 1
            FROM information_schema.tables
            WHERE table_schema = DATABASE()
              AND table_name = 'legacy_spam_reports'
        ) THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Les tables spam_reports historique et legacy_spam_reports existent simultanement.';
        END IF;

        RENAME TABLE spam_reports TO legacy_spam_reports;
    END IF;
END$$

CALL ub_rename_old_spam_reports()$$
DROP PROCEDURE ub_rename_old_spam_reports$$

DELIMITER ;

-- Objets crees par erreur dans UserBot par d'anciennes tentatives de migration.
-- Leur suppression ne concerne que la base actuellement selectionnee.
DROP TABLE IF EXISTS `keys`;
DROP TABLE IF EXISTS moderation_cases;
DROP TABLE IF EXISTS affiliate_keys;
DROP TABLE IF EXISTS bans_logs;
DROP TABLE IF EXISTS warnings_logs;
DROP TABLE IF EXISTS demandes_logs;



CREATE TABLE IF NOT EXISTS schema_migrations (
    version INT UNSIGNED NOT NULL,
    name VARCHAR(255) NOT NULL,
    applied_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS guild_settings (
    guild_id VARCHAR(20) NOT NULL,
    setting_key VARCHAR(100) NOT NULL,
    setting_value JSON NULL,
    updated_by VARCHAR(20) NULL,
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (guild_id, setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_alerts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL DEFAULT '0',
    user_id VARCHAR(20) NOT NULL,
    trigger_text VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    cooldown_seconds INT UNSIGNED NOT NULL DEFAULT 300,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_alert (guild_id, user_id, trigger_text),
    KEY idx_user_alerts_active (guild_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- L'index doit distinguer les variantes avec et sans accents.
-- Cette instruction repare aussi une table user_alerts creee par une version precedente.
ALTER TABLE user_alerts
    MODIFY trigger_text VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL;

CREATE TABLE IF NOT EXISTS cf_profiles (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL DEFAULT '0',
    display_name VARCHAR(100) NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_cf_user_active (guild_id, user_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS custom_commands (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL DEFAULT '0',
    command_name VARCHAR(100) NOT NULL,
    aliases TEXT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    content TEXT NOT NULL,
    button_label VARCHAR(100) NULL,
    button_url VARCHAR(2048) NULL,
    created_by VARCHAR(20) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_by VARCHAR(20) NULL,
    updated_at DATETIME(3) NULL,
    use_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uq_custom_command (guild_id, command_name),
    FULLTEXT KEY ft_custom_commands (command_name, content)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message_templates (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL DEFAULT '0',
    template_key VARCHAR(100) NOT NULL,
    content MEDIUMTEXT NOT NULL,
    updated_by VARCHAR(20) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_message_template (guild_id, template_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reminders (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    channel_id VARCHAR(20) NULL,
    content VARCHAR(1500) NOT NULL,
    due_at DATETIME(3) NOT NULL,
    delivery_type ENUM('dm','channel') NOT NULL DEFAULT 'dm',
    recurrence_seconds BIGINT UNSIGNED NULL,
    status ENUM('pending','processing','failed','dead','sent','cancelled') NOT NULL DEFAULT 'pending',
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    next_attempt_at DATETIME(3) NULL,
    last_error VARCHAR(1000) NULL,
    sent_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_reminders_due (status, next_attempt_at, due_at),
    KEY idx_reminders_user (guild_id, user_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS moderation_mutes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    moderator_user_id VARCHAR(20) NULL,
    reason VARCHAR(1000) NULL,
    starts_at DATETIME(3) NOT NULL,
    ends_at DATETIME(3) NOT NULL,
    status ENUM('active','processing','expired','revoked','failed') NOT NULL DEFAULT 'active',
    last_error VARCHAR(1000) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_active_mute_user (guild_id, user_id),
    KEY idx_mutes_due (status, ends_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS giveaways (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL,
    prize VARCHAR(255) NOT NULL,
    winner_count TINYINT UNSIGNED NOT NULL,
    channel_id VARCHAR(20) NOT NULL,
    duration_ms BIGINT UNSIGNED NOT NULL,
    host_user_id VARCHAR(20) NOT NULL,
    message_id VARCHAR(20) NULL,
    excluded_user_ids JSON NOT NULL,
    status ENUM('draft','scheduled','running','drawing','ended','cancelled','failed') NOT NULL DEFAULT 'draft',
    scheduled_at DATETIME(3) NULL,
    starts_at DATETIME(3) NULL,
    ends_at DATETIME(3) NULL,
    drawn_at DATETIME(3) NULL,
    failure_reason VARCHAR(1000) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_giveaways_due (status, ends_at),
    KEY idx_giveaways_guild (guild_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS giveaway_winners (
    giveaway_id BIGINT UNSIGNED NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    position TINYINT UNSIGNED NOT NULL,
    selected_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (giveaway_id, user_id),
    CONSTRAINT fk_giveaway_winners_giveaway FOREIGN KEY (giveaway_id) REFERENCES giveaways(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS temporary_voice_channels (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL DEFAULT '0',
    channel_id VARCHAR(20) NOT NULL,
    owner_user_id VARCHAR(20) NULL,
    paired_text_channel_id VARCHAR(20) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_temp_voice_channel (channel_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS poll_votes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL DEFAULT '0',
    message_id VARCHAR(20) NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    choice ENUM('yes','wait','no') NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_poll_vote (message_id, user_id),
    KEY idx_poll_choice (message_id, choice)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS spam_reports (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    report_id VARCHAR(64) NOT NULL,
    guild_id VARCHAR(20) NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    report_message_id VARCHAR(20) NULL,
    sanction_type VARCHAR(32) NOT NULL DEFAULT 'none',
    status VARCHAR(32) NOT NULL DEFAULT 'pending',
    score DECIMAL(6,3) NULL,
    explanation JSON NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    handled_by VARCHAR(20) NULL,
    handled_at DATETIME(3) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_spam_report_id (report_id),
    KEY idx_spam_reports_status (guild_id, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_events (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NULL,
    actor_user_id VARCHAR(20) NULL,
    event_type VARCHAR(100) NOT NULL,
    target_type VARCHAR(50) NULL,
    target_id VARCHAR(100) NULL,
    correlation_id VARCHAR(36) NULL,
    payload JSON NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    KEY idx_audit_guild_created (guild_id, created_at),
    KEY idx_audit_correlation (correlation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Les tables bans_logs, warnings_logs, demandes_logs et keys restent dans leurs bases externes.


DELIMITER $$
DROP PROCEDURE IF EXISTS ub_migrate_legacy$$
CREATE PROCEDURE ub_migrate_legacy()
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_alerts') THEN
        INSERT INTO user_alerts (id, guild_id, user_id, trigger_text)
        SELECT id, @USERBOT_GUILD_ID, discordID, LEFT(text, 255)
        FROM legacy_alerts
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            user_id = VALUES(user_id),
            trigger_text = VALUES(trigger_text);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_cf') THEN
        INSERT INTO cf_profiles (id, guild_id, display_name, user_id, is_active)
        SELECT id, @USERBOT_GUILD_ID, LEFT(pseudo, 100), discordID, active
        FROM legacy_cf
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            display_name = VALUES(display_name),
            user_id = VALUES(user_id),
            is_active = VALUES(is_active);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_commands') THEN
        INSERT INTO custom_commands
            (id, guild_id, command_name, aliases, is_active, content, button_label, button_url, created_by, created_at, updated_by, updated_at, use_count)
        SELECT id, @USERBOT_GUILD_ID, LEFT(name, 100), aliases, active, content,
               LEFT(textLinkButton, 100), LEFT(linkButton, 2048), author,
               CASE
                   WHEN createdAt REGEXP '^[0-9]{9,10}$' THEN FROM_UNIXTIME(CAST(createdAt AS UNSIGNED))
                   ELSE COALESCE(STR_TO_DATE(createdAt, '%Y-%m-%d %H:%i:%s'), CURRENT_TIMESTAMP(3))
               END,
               lastModificationBy,
               CASE
                   WHEN lastModificationAt REGEXP '^[0-9]{9,10}$' THEN FROM_UNIXTIME(CAST(lastModificationAt AS UNSIGNED))
                   ELSE STR_TO_DATE(lastModificationAt, '%Y-%m-%d %H:%i:%s')
               END,
               GREATEST(COALESCE(numberOfUses, 0), 0)
        FROM legacy_commands
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            command_name = VALUES(command_name),
            aliases = VALUES(aliases),
            is_active = VALUES(is_active),
            content = VALUES(content),
            button_label = VALUES(button_label),
            button_url = VALUES(button_url),
            created_by = VALUES(created_by),
            created_at = VALUES(created_at),
            updated_by = VALUES(updated_by),
            updated_at = VALUES(updated_at),
            use_count = VALUES(use_count);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_forms') THEN
        INSERT INTO message_templates (id, guild_id, template_key, content)
        SELECT id, @USERBOT_GUILD_ID, LEFT(name, 100), content
        FROM legacy_forms
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            template_key = VALUES(template_key),
            content = VALUES(content);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_reminders') THEN
        INSERT INTO reminders
            (id, guild_id, user_id, channel_id, content, due_at, delivery_type, status, attempts, next_attempt_at)
        SELECT id, @USERBOT_GUILD_ID, discordID, channel, LEFT(reminder, 1500),
               FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED)),
               IF(private = 1, 'dm', 'channel'),
               IF(CAST(timestampEnd AS UNSIGNED) > UNIX_TIMESTAMP(), 'pending', 'sent'),
               0,
               IF(CAST(timestampEnd AS UNSIGNED) > UNIX_TIMESTAMP(), FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED)), NULL)
        FROM legacy_reminders
        WHERE timestampEnd REGEXP '^[0-9]{1,10}$'
          AND CAST(timestampEnd AS UNSIGNED) > 0
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            user_id = VALUES(user_id),
            channel_id = VALUES(channel_id),
            content = VALUES(content),
            due_at = VALUES(due_at),
            delivery_type = VALUES(delivery_type),
            status = VALUES(status),
            next_attempt_at = VALUES(next_attempt_at);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_mute') THEN
        INSERT INTO moderation_mutes (guild_id, user_id, starts_at, ends_at, status)
        SELECT @USERBOT_GUILD_ID, discordID, FROM_UNIXTIME(CAST(timestampStart AS UNSIGNED)), FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED)),
               IF(CAST(timestampEnd AS UNSIGNED) > UNIX_TIMESTAMP(), 'active', 'expired')
        FROM legacy_mute WHERE CAST(timestampEnd AS UNSIGNED) > 0
        ON DUPLICATE KEY UPDATE starts_at = VALUES(starts_at), ends_at = VALUES(ends_at), status = VALUES(status);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_giveaways') THEN
        INSERT INTO giveaways
            (id, guild_id, prize, winner_count, channel_id, duration_ms, host_user_id, message_id, excluded_user_ids,
             status, starts_at, ends_at, drawn_at)
        SELECT id,
               @USERBOT_GUILD_ID,
               prize,
               LEAST(GREATEST(winnersCount, 1), 255),
               channel,
               CASE
                   -- Avant le demarrage : timestampEnd contient une duree en ms.
                   WHEN started = 0 AND timestampEnd REGEXP '^[0-9]+$'
                       THEN GREATEST(CAST(timestampEnd AS UNSIGNED), 60000)
                   -- Apres demarrage : timestampEnd contient un timestamp Unix.
                   WHEN started = 1 AND timestampEnd REGEXP '^[0-9]{9,10}$'
                       THEN GREATEST(
                           (CAST(timestampEnd AS SIGNED) - CAST(UNIX_TIMESTAMP() AS SIGNED)) * 1000,
                           60000
                       )
                   ELSE 60000
               END,
               hostedBy,
               messageId,
               CASE
                   WHEN excludedIds IS NULL OR TRIM(excludedIds) = '' THEN JSON_ARRAY()
                   ELSE CONCAT('["', REPLACE(REPLACE(TRIM(excludedIds), ' ', ''), ',', '","'), '"]')
               END,
               CASE WHEN ended = 1 THEN 'ended' WHEN started = 1 THEN 'running' ELSE 'draft' END,
               CASE
                   WHEN started = 1 AND timestampEnd REGEXP '^[0-9]{9,10}$' AND ended = 1
                       THEN DATE_SUB(FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED)), INTERVAL 60 SECOND)
                   WHEN started = 1 THEN CURRENT_TIMESTAMP(3)
                   ELSE NULL
               END,
               CASE
                   WHEN started = 1 AND timestampEnd REGEXP '^[0-9]{9,10}$'
                       THEN FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED))
                   ELSE NULL
               END,
               CASE
                   WHEN ended = 1 AND timestampEnd REGEXP '^[0-9]{9,10}$'
                       THEN FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED))
                   ELSE NULL
               END
        FROM legacy_giveaways
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            prize = VALUES(prize),
            winner_count = VALUES(winner_count),
            channel_id = VALUES(channel_id),
            duration_ms = VALUES(duration_ms),
            host_user_id = VALUES(host_user_id),
            message_id = VALUES(message_id),
            excluded_user_ids = VALUES(excluded_user_ids),
            status = VALUES(status),
            starts_at = VALUES(starts_at),
            ends_at = VALUES(ends_at),
            drawn_at = VALUES(drawn_at);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_vocal') THEN
        INSERT INTO temporary_voice_channels (id, guild_id, channel_id)
        SELECT id, @USERBOT_GUILD_ID, channelId
        FROM legacy_vocal
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            channel_id = VALUES(channel_id);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_votes') THEN
        INSERT INTO poll_votes (id, guild_id, message_id, user_id, choice, created_at, updated_at)
        SELECT id, @USERBOT_GUILD_ID, messageId, memberId,
               CASE vote WHEN 'yes' THEN 'yes' WHEN 'wait' THEN 'wait' ELSE 'no' END,
               CASE
                   WHEN createdAt REGEXP '^[0-9]{9,10}$' THEN FROM_UNIXTIME(CAST(createdAt AS UNSIGNED))
                   ELSE COALESCE(STR_TO_DATE(createdAt, '%Y-%m-%d %H:%i:%s'), CURRENT_TIMESTAMP(3))
               END,
               CASE
                   WHEN editedAt REGEXP '^[0-9]{9,10}$' THEN FROM_UNIXTIME(CAST(editedAt AS UNSIGNED))
                   ELSE STR_TO_DATE(editedAt, '%Y-%m-%d %H:%i:%s')
               END
        FROM legacy_votes
        ON DUPLICATE KEY UPDATE
            guild_id = VALUES(guild_id),
            message_id = VALUES(message_id),
            user_id = VALUES(user_id),
            choice = VALUES(choice),
            created_at = VALUES(created_at),
            updated_at = VALUES(updated_at);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_spam_reports') THEN
        INSERT INTO spam_reports
            (id, report_id, guild_id, user_id, report_message_id, sanction_type, status, created_at, handled_by, handled_at)
        SELECT id, report_id, guild_id, user_id, report_message_id, sanction_type, status,
               FROM_UNIXTIME(created_at), handled_by, FROM_UNIXTIME(handled_at)
        FROM legacy_spam_reports
        ON DUPLICATE KEY UPDATE
            report_id = VALUES(report_id),
            guild_id = VALUES(guild_id),
            user_id = VALUES(user_id),
            report_message_id = VALUES(report_message_id),
            sanction_type = VALUES(sanction_type),
            status = VALUES(status),
            created_at = VALUES(created_at),
            handled_by = VALUES(handled_by),
            handled_at = VALUES(handled_at);
    END IF;
END$$
CALL ub_migrate_legacy()$$
DROP PROCEDURE ub_migrate_legacy$$
DELIMITER ;


-- Validation complete des donnees migrees avant suppression des anciennes tables.
-- Toutes les comparaisons texte sont forcees en binaire afin d'ignorer les
-- differences de collation entre l'ancien schema et le nouveau schema.
DELIMITER $$
DROP PROCEDURE IF EXISTS ub_validate_legacy$$
CREATE PROCEDURE ub_validate_legacy()
BEGIN
    DECLARE v_expected BIGINT UNSIGNED DEFAULT 0;
    DECLARE v_matched BIGINT UNSIGNED DEFAULT 0;
    DECLARE v_error VARCHAR(255);

    SET @UB_COUNT_ALERTS = 0;
    SET @UB_COUNT_CF = 0;
    SET @UB_COUNT_COMMANDS = 0;
    SET @UB_COUNT_FORMS = 0;
    SET @UB_COUNT_GIVEAWAYS = 0;
    SET @UB_COUNT_MUTES = 0;
    SET @UB_COUNT_REMINDERS = 0;
    SET @UB_COUNT_SPAM_REPORTS = 0;
    SET @UB_COUNT_VOCAL = 0;
    SET @UB_COUNT_VOTES = 0;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_alerts' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_alerts;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_alerts l
        INNER JOIN user_alerts n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.user_id = BINARY l.discordID
          AND BINARY n.trigger_text = BINARY LEFT(l.text, 255);
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour alerts : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_ALERTS = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_cf' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_cf;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_cf l
        INNER JOIN cf_profiles n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.display_name = BINARY LEFT(l.pseudo, 100)
          AND BINARY n.user_id = BINARY l.discordID
          AND n.is_active = l.active;
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour cf : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_CF = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_commands' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_commands;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_commands l
        INNER JOIN custom_commands n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.command_name = BINARY LEFT(l.name, 100)
          AND (BINARY n.aliases <=> BINARY l.aliases)
          AND n.is_active = l.active
          AND BINARY n.content = BINARY l.content
          AND (BINARY n.button_label <=> BINARY LEFT(l.textLinkButton, 100))
          AND (BINARY n.button_url <=> BINARY LEFT(l.linkButton, 2048))
          AND BINARY n.created_by = BINARY l.author
          AND UNIX_TIMESTAMP(n.created_at) = CAST(l.createdAt AS UNSIGNED)
          AND (BINARY n.updated_by <=> BINARY l.lastModificationBy)
          AND (
                (l.lastModificationAt IS NULL AND n.updated_at IS NULL)
                OR UNIX_TIMESTAMP(n.updated_at) = CAST(l.lastModificationAt AS UNSIGNED)
              )
          AND n.use_count = l.numberOfUses;
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour commands : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_COMMANDS = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_forms' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_forms;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_forms l
        INNER JOIN message_templates n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.template_key = BINARY LEFT(l.name, 100)
          AND BINARY n.content = BINARY l.content;
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour forms : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_FORMS = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_reminders' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_reminders;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_reminders l
        INNER JOIN reminders n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.user_id = BINARY l.discordID
          AND BINARY n.channel_id = BINARY l.channel
          AND BINARY n.content = BINARY LEFT(l.reminder, 1500)
          AND BINARY n.delivery_type = BINARY IF(l.private = 1, 'dm', 'channel')
          AND UNIX_TIMESTAMP(n.due_at) = CAST(l.timestampEnd AS UNSIGNED);
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour reminders : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_REMINDERS = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_mute' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_mute;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_mute l
        INNER JOIN moderation_mutes n
            ON BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
           AND BINARY n.user_id = BINARY l.discordID
           AND UNIX_TIMESTAMP(n.starts_at) = CAST(l.timestampStart AS UNSIGNED)
           AND UNIX_TIMESTAMP(n.ends_at) = CAST(l.timestampEnd AS UNSIGNED);
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour mute : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_MUTES = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_giveaways' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_giveaways;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_giveaways l
        INNER JOIN giveaways n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.prize = BINARY l.prize
          AND n.winner_count = LEAST(GREATEST(l.winnersCount, 1), 255)
          AND BINARY n.channel_id = BINARY l.channel
          AND BINARY n.host_user_id = BINARY l.hostedBy
          AND (BINARY n.message_id <=> BINARY l.messageId)
          AND BINARY n.status = BINARY CASE WHEN l.ended = 1 THEN 'ended' WHEN l.started = 1 THEN 'running' ELSE 'draft' END
          AND (
                (l.started = 0 AND n.ends_at IS NULL)
                OR
                (l.started = 1 AND UNIX_TIMESTAMP(n.ends_at) = CAST(l.timestampEnd AS UNSIGNED))
              )
          AND BINARY REPLACE(REPLACE(REPLACE(CAST(n.excluded_user_ids AS CHAR), '[', ''), ']', ''), '"', '')
              = BINARY REPLACE(TRIM(l.excludedIds), ' ', '');
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour giveaways : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_GIVEAWAYS = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_vocal' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_vocal;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_vocal l
        INNER JOIN temporary_voice_channels n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.channel_id = BINARY l.channelId;
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour vocal : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_VOCAL = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_votes' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_votes;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_votes l
        INNER JOIN poll_votes n ON n.id = l.id
        WHERE BINARY n.guild_id = BINARY @USERBOT_GUILD_ID
          AND BINARY n.message_id = BINARY l.messageId
          AND BINARY n.user_id = BINARY l.memberId
          AND BINARY n.choice = BINARY CASE l.vote WHEN 'yes' THEN 'yes' WHEN 'wait' THEN 'wait' ELSE 'no' END
          AND UNIX_TIMESTAMP(n.created_at) = CAST(l.createdAt AS UNSIGNED)
          AND (
                (l.editedAt IS NULL AND n.updated_at IS NULL)
                OR UNIX_TIMESTAMP(n.updated_at) = CAST(l.editedAt AS UNSIGNED)
              );
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour votes : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_VOTES = v_expected;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE BINARY table_schema = BINARY DATABASE() AND table_name = 'legacy_spam_reports' AND table_type = 'BASE TABLE') THEN
        SELECT COUNT(*) INTO v_expected FROM legacy_spam_reports;
        SELECT COUNT(*) INTO v_matched
        FROM legacy_spam_reports l
        INNER JOIN spam_reports n ON n.id = l.id
        WHERE BINARY n.report_id = BINARY l.report_id
          AND BINARY n.guild_id = BINARY l.guild_id
          AND BINARY n.user_id = BINARY l.user_id
          AND (BINARY n.report_message_id <=> BINARY l.report_message_id)
          AND BINARY n.sanction_type = BINARY l.sanction_type
          AND BINARY n.status = BINARY l.status
          AND UNIX_TIMESTAMP(n.created_at) = l.created_at
          AND (BINARY n.handled_by <=> BINARY l.handled_by)
          AND (
                (l.handled_at IS NULL AND n.handled_at IS NULL)
                OR UNIX_TIMESTAMP(n.handled_at) = l.handled_at
              );
        IF v_expected <> v_matched THEN
            SET v_error = CONCAT('Validation echouee pour spam_reports : ', v_matched, '/', v_expected);
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_error;
        END IF;
        SET @UB_COUNT_SPAM_REPORTS = v_expected;
    END IF;
END$$
CALL ub_validate_legacy()$$
DROP PROCEDURE ub_validate_legacy$$
DELIMITER ;

-- Trace durable de la migration. Elle n'est ajoutee que lorsqu'une source
-- historique a reellement ete migree, ce qui evite les doublons au rejeu.
DELIMITER $$
CREATE OR REPLACE PROCEDURE ub_record_migration()
BEGIN
    IF COALESCE(@UB_COUNT_ALERTS, 0)
       + COALESCE(@UB_COUNT_CF, 0)
       + COALESCE(@UB_COUNT_COMMANDS, 0)
       + COALESCE(@UB_COUNT_FORMS, 0)
       + COALESCE(@UB_COUNT_GIVEAWAYS, 0)
       + COALESCE(@UB_COUNT_MUTES, 0)
       + COALESCE(@UB_COUNT_REMINDERS, 0)
       + COALESCE(@UB_COUNT_SPAM_REPORTS, 0)
       + COALESCE(@UB_COUNT_VOCAL, 0)
       + COALESCE(@UB_COUNT_VOTES, 0) > 0 THEN

        INSERT INTO audit_events (
            guild_id,
            actor_user_id,
            event_type,
            target_type,
            target_id,
            correlation_id,
            payload
        )
        VALUES (
            @USERBOT_GUILD_ID,
            NULL,
            'database_migration_completed',
            'database',
            DATABASE(),
            'userbot-schema-v5',
            JSON_OBJECT(
                'alerts', @UB_COUNT_ALERTS,
                'cf_profiles', @UB_COUNT_CF,
                'custom_commands', @UB_COUNT_COMMANDS,
                'message_templates', @UB_COUNT_FORMS,
                'giveaways', @UB_COUNT_GIVEAWAYS,
                'moderation_mutes', @UB_COUNT_MUTES,
                'reminders', @UB_COUNT_REMINDERS,
                'spam_reports', @UB_COUNT_SPAM_REPORTS,
                'temporary_voice_channels', @UB_COUNT_VOCAL,
                'poll_votes', @UB_COUNT_VOTES,
                'obsolete_fields_discarded', JSON_ARRAY('giveaways.timeoutId', 'reminders.timeoutId')
            )
        );
    END IF;
END$$
CALL ub_record_migration()$$
DROP PROCEDURE ub_record_migration$$
DELIMITER ;

INSERT INTO schema_migrations (version, name)
VALUES (5, 'complete_clean_migration_mariadb104')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Les vues de compatibilite ont deja ete retirees au debut du script.

-- Suppression definitive des anciennes tables apres validation reussie.
DROP TABLE IF EXISTS legacy_alerts;
DROP TABLE IF EXISTS legacy_cf;
DROP TABLE IF EXISTS legacy_commands;
DROP TABLE IF EXISTS legacy_forms;
DROP TABLE IF EXISTS legacy_giveaways;
DROP TABLE IF EXISTS legacy_mute;
DROP TABLE IF EXISTS legacy_reminders;
DROP TABLE IF EXISTS legacy_spam_reports;
DROP TABLE IF EXISTS legacy_vocal;
DROP TABLE IF EXISTS legacy_votes;

-- Controle final bloquant : en cas d'objet obsolete restant, le script echoue.
DELIMITER $$
CREATE OR REPLACE PROCEDURE ub_assert_final_state()
BEGIN
    DECLARE v_legacy BIGINT UNSIGNED DEFAULT 0;
    DECLARE v_views BIGINT UNSIGNED DEFAULT 0;
    DECLARE v_external BIGINT UNSIGNED DEFAULT 0;

    SELECT COUNT(*) INTO v_legacy
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
      AND table_name LIKE 'legacy\_%' ESCAPE '\\';

    SELECT COUNT(*) INTO v_views
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
      AND table_type = 'VIEW'
      AND table_name IN ('alerts','cf','commands','forms','mute','vocal','votes');

    SELECT COUNT(*) INTO v_external
    FROM information_schema.tables
    WHERE table_schema = DATABASE()
      AND table_name IN (
          'moderation_cases','affiliate_keys','bans_logs',
          'warnings_logs','demandes_logs','keys'
      );

    IF v_legacy <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nettoyage incomplet : des tables legacy subsistent.';
    END IF;

    IF v_views <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Nettoyage incomplet : des vues de compatibilite subsistent.';
    END IF;

    IF v_external <> 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Separation incomplete : des objets moderation/urls_api subsistent dans UserBot.';
    END IF;
END$$
CALL ub_assert_final_state()$$
DROP PROCEDURE ub_assert_final_state$$
DELIMITER ;

-- ============================================================================
-- SCHEMA V6 (refonte TypeScript)
--
-- Section rejouable : chaque etape verifie l'etat reel de la base
-- (information_schema) avant d'agir, et les etapes de donnees ne s'executent
-- qu'une fois (tant que la colonne custom_commands.aliases existe).
--
-- Les colonnes DATETIME historiques ne sont pas converties : created_at et
-- updated_at d'avant la refonte peuvent presenter un decalage de 1 a 2 heures.
-- Ce decalage est connu et accepte.
-- ============================================================================

-- Fonctionnalites supprimees.
DROP TABLE IF EXISTS guild_settings;
DROP TABLE IF EXISTS cf_profiles;

CREATE TABLE IF NOT EXISTS custom_command_triggers (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL,
    command_id BIGINT UNSIGNED NOT NULL,
    trigger_name VARCHAR(100) NOT NULL,
    is_primary TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_custom_command_trigger (guild_id, trigger_name),
    KEY idx_custom_command_triggers_command (command_id),
    CONSTRAINT fk_custom_command_triggers_command FOREIGN KEY (command_id) REFERENCES custom_commands(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS scheduled_tasks (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL,
    task_type ENUM('slowmode_end','join_role_removal') NOT NULL,
    target_id VARCHAR(20) NOT NULL,
    payload JSON NULL,
    due_at DATETIME(3) NOT NULL,
    status ENUM('pending','processing','failed') NOT NULL DEFAULT 'pending',
    attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    next_attempt_at DATETIME(3) NULL,
    last_error VARCHAR(1000) NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_scheduled_task (guild_id, task_type, target_id),
    KEY idx_scheduled_tasks_due (status, next_attempt_at, due_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS join_ban_prompts (
    message_id VARCHAR(20) NOT NULL,
    guild_id VARCHAR(20) NOT NULL,
    channel_id VARCHAR(20) NOT NULL,
    user_id VARCHAR(20) NOT NULL,
    status ENUM('watching','confirming','done','expired') NOT NULL DEFAULT 'watching',
    selected_emoji VARCHAR(100) NULL,
    moderator_user_id VARCHAR(20) NULL,
    expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (message_id),
    KEY idx_join_ban_prompts_due (status, expires_at),
    KEY idx_join_ban_prompts_user (guild_id, user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message_reports (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    guild_id VARCHAR(20) NOT NULL,
    message_id VARCHAR(20) NOT NULL,
    channel_id VARCHAR(20) NOT NULL,
    author_user_id VARCHAR(20) NOT NULL,
    report_message_id VARCHAR(20) NULL,
    status ENUM('open','deleted','closed') NOT NULL DEFAULT 'open',
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_message_report_message (message_id),
    KEY idx_message_reports_status (guild_id, status, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message_report_reporters (
    report_id BIGINT UNSIGNED NOT NULL,
    reporter_user_id VARCHAR(20) NOT NULL,
    source ENUM('reaction','context_menu') NOT NULL,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    PRIMARY KEY (report_id, reporter_user_id),
    CONSTRAINT fk_message_report_reporters_report FOREIGN KEY (report_id) REFERENCES message_reports(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

DELIMITER $$
DROP PROCEDURE IF EXISTS ub_migrate_v6$$
CREATE PROCEDURE ub_migrate_v6()
BEGIN
    -- Declencheurs de commandes : un par nom de commande, plus un par alias.
    -- Aucun arbitrage silencieux : si deux commandes differentes revendiquent le
    -- meme declencheur (nom ou alias), la migration s'arrete AVANT toute ecriture
    -- et liste les conflits ; il faut les corriger dans custom_commands puis relancer.
    -- Seuls les doublons internes a une meme commande (alias egal a son nom, alias
    -- repete) sont elimines sans bruit : ils ne changent rien a la commande appelee.
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'custom_commands' AND column_name = 'aliases'
    ) THEN
        DROP TEMPORARY TABLE IF EXISTS ub_trigger_candidates;
        CREATE TEMPORARY TABLE ub_trigger_candidates (
            guild_id VARCHAR(20) NOT NULL,
            command_id BIGINT UNSIGNED NOT NULL,
            command_name VARCHAR(100) NOT NULL,
            -- Meme collation que custom_command_triggers.trigger_name (unicite identique).
            trigger_name VARCHAR(100) COLLATE utf8mb4_unicode_ci NOT NULL,
            is_primary TINYINT(1) NOT NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

        INSERT INTO ub_trigger_candidates (guild_id, command_id, command_name, trigger_name, is_primary)
        SELECT guild_id, id, command_name, LOWER(TRIM(command_name)), 1
        FROM custom_commands;

        INSERT INTO ub_trigger_candidates (guild_id, command_id, command_name, trigger_name, is_primary)
        WITH RECURSIVE split (command_id, guild_id, command_name, position, item, rest) AS (
            SELECT id, guild_id, command_name, 0, CAST('' AS CHAR(1000)), CAST(CONCAT(LEFT(aliases, 60000), ',') AS CHAR(60001))
            FROM custom_commands
            WHERE aliases IS NOT NULL AND TRIM(aliases) <> ''
            UNION ALL
            SELECT command_id, guild_id, command_name, position + 1,
                   CAST(TRIM(SUBSTRING_INDEX(rest, ',', 1)) AS CHAR(1000)),
                   CAST(SUBSTRING(rest, LOCATE(',', rest) + 1) AS CHAR(60001))
            FROM split
            WHERE rest <> ''
        )
        SELECT guild_id, command_id, command_name, LEFT(LOWER(item), 100), 0
        FROM split
        WHERE position > 0 AND item <> '';

        IF EXISTS (
            SELECT 1 FROM ub_trigger_candidates
            GROUP BY guild_id, trigger_name
            HAVING COUNT(DISTINCT command_id) > 1
        ) THEN
            SELECT trigger_name AS declencheur_en_conflit,
                   GROUP_CONCAT(DISTINCT CONCAT(command_name, ' (id ', command_id, ', ', IF(is_primary = 1, 'nom', 'alias'), ')')
                                ORDER BY command_id SEPARATOR ' / ') AS commandes_concernees
            FROM ub_trigger_candidates
            GROUP BY guild_id, trigger_name
            HAVING COUNT(DISTINCT command_id) > 1
            ORDER BY trigger_name;
            DROP TEMPORARY TABLE ub_trigger_candidates;
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Migration v6 arretee : des noms ou alias de commandes personnalisees sont revendiques par plusieurs commandes (liste ci-dessus). Corrigez custom_commands puis relancez ; rien n a ete modifie pour ces commandes.';
        END IF;

        -- Plus aucun conflit entre commandes : IGNORE n'ecarte que les doublons internes.
        INSERT IGNORE INTO custom_command_triggers (guild_id, command_id, trigger_name, is_primary)
        SELECT guild_id, command_id, trigger_name, is_primary
        FROM ub_trigger_candidates
        ORDER BY is_primary DESC, command_id;

        DROP TEMPORARY TABLE ub_trigger_candidates;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'custom_commands' AND index_name = 'ft_custom_commands'
    ) THEN
        ALTER TABLE custom_commands DROP INDEX ft_custom_commands;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'custom_commands' AND column_name = 'aliases'
    ) THEN
        ALTER TABLE custom_commands DROP COLUMN aliases;
    END IF;

    -- Giveaways : l'etat "scheduled" disparait, les giveaways concernes redeviennent des brouillons.
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'giveaways'
          AND column_name = 'status' AND column_type LIKE '%''scheduled''%'
    ) THEN
        UPDATE giveaways SET status = 'draft' WHERE status = 'scheduled';
        ALTER TABLE giveaways
            MODIFY status ENUM('draft','running','drawing','ended','cancelled','failed') NOT NULL DEFAULT 'draft';
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'giveaways' AND column_name = 'scheduled_at'
    ) THEN
        ALTER TABLE giveaways DROP COLUMN scheduled_at;
    END IF;

    -- Mutes : l'historique est conserve, l'unicite ne porte plus que sur les mutes en cours
    -- (colonne generee NULL pour les mutes termines, donc non soumise a l'index unique).
    IF EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'moderation_mutes' AND index_name = 'uq_active_mute_user'
    ) THEN
        ALTER TABLE moderation_mutes DROP INDEX uq_active_mute_user;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'moderation_mutes' AND column_name = 'attempts'
    ) THEN
        ALTER TABLE moderation_mutes ADD COLUMN attempts TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER last_error;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'moderation_mutes' AND column_name = 'next_attempt_at'
    ) THEN
        ALTER TABLE moderation_mutes ADD COLUMN next_attempt_at DATETIME(3) NULL AFTER attempts;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'moderation_mutes' AND column_name = 'active_user_id'
    ) THEN
        ALTER TABLE moderation_mutes
            ADD COLUMN active_user_id VARCHAR(20)
            GENERATED ALWAYS AS (IF(`status` IN ('active','processing'), `user_id`, NULL)) PERSISTENT;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'moderation_mutes' AND index_name = 'uq_active_mute_member'
    ) THEN
        ALTER TABLE moderation_mutes ADD UNIQUE KEY uq_active_mute_member (guild_id, active_user_id);
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE() AND table_name = 'moderation_mutes' AND index_name = 'idx_mutes_member'
    ) THEN
        ALTER TABLE moderation_mutes ADD KEY idx_mutes_member (guild_id, user_id);
    END IF;
END$$
CALL ub_migrate_v6()$$
DROP PROCEDURE ub_migrate_v6$$
DELIMITER ;

-- Modeles par defaut globaux (guild_id = '0') : un modele propre au serveur les remplace.
-- INSERT IGNORE : un modele deja modifie n'est jamais ecrase.
INSERT IGNORE INTO message_templates (guild_id, template_key, content) VALUES
('0', 'bvn', '## Bienvenue sur le serveur d''Entraide informatique !\n\nPremière communauté francophone d''entraide et de conseils informatique !\nVenez apprendre et partager vos connaissances.\n\nDe l''informatique à la mécanique, tout en passant par des évènements rassemblant différentes communautés de passionnés, notre serveur offre un vaste choix de domaines de compétences, et vous laisse la possibilité d''interagir uniquement avec ce que vous préférez.\n\nℹ️ **__INFOS PRATIQUES__**\n\nUne fois le règlement validé, vous pouvez définir vos accès selon vos envies. Pour cela il faut vous rendre tout en haut de la liste des salons, dans l''onglet <id:customize>. Vous pourrez ainsi choisir les rôles que vous souhaitez !\n\nN''hésitez pas également à visiter notre <id:guide> ainsi que notre <#768173879087726643> pour obtenir des réponses à vos questions sur le serveur.\n\n📌 **__SUIVRE CAPET__**\n\n<:youtube:1095475065463783576> [YouTube](https://youtube.com/capetlevrai)\n<:twitch:1095475093104246944> [Twitch](https://twitch.tv/capetlevrai)\n<:x_twitter:1167515658494427267> [X](https://x.com/capetlevrai)'),
('0', 'faq_1', '🛡️ **__Les différents rôles du staff__**\n\n<@&475406297127452673> - Leaders de l''équipe de modération. Ils veillent à acter des décisions proposées par l''équipe de modération mais aussi l''équipe de certifiés ainsi que de trancher en cas d''indécisions. Ils s''occupent du serveur et de son fonctionnement.\n\n<@&475410429347233792> - Ils représentent l''image de la modération du Discord, tant au sein du serveur qu''à l''extérieur. Ils doivent faire preuve d''impartialité dans les échanges et veiller au bon fonctionnement du Discord. Ils s''occupent de la gestion quotidienne et sanctionnent lorsqu''il y a besoin.\n\n<@&475412267844894722> - Ils représentent l''image de la qualité technique du Discord, tant au sein du serveur qu''à l''extérieur. Ils peuvent modérer en cas de problème mineur ou d''absence de modérateur. Ils s''occupent quotidiennement de l''aspect technique des diverses catégories.\n\n<@&481551733097627652> - Ils font parti des membres qui sortent du lot par leur volonté d''aider et de faire du serveur un lieu de partage. Ils n''ont pas nécessairement des compétences poussées mais ils sont volontaires et actifs.\n\n<@&768221452008554516> - Il s''agit des membres les plus actifs et qui respectent le règlement.\n\n<@&615976083908591764> - Il s''agit des membres qui ont boosté le serveur via leur abonnement Nitro. Merci à eux !\n\n<@&476445477039112218> - Il s''agit des membres sanctionnés, ils ne peuvent plus écrire dans l''ensemble des salons, excepté le salon médiation, afin de pouvoir communiquer exclusivement avec l''équipe de modération.'),
('0', 'faq_2', '❔ **__Les questions courantes__**\n\n**Q : "Je n''ai pas accès à tous les salons, est-ce normal ?"**\nR : Vous avez accès au salon <id:customize> qui vous permet de sélectionner les catégories supplémentaires qui vous intéressent !\n\n**Q : "Un membre a un comportement inapproprié, que puis-je faire ?"**\nR : Afin de faciliter la modération, nous avons mis en place un système de signalements, il vous suffit de réagir à un message allant à l''encontre des règles avec 🚨 ou en réalisant un clic droit > "Apps" > "signaler". Bien sûr, tout abus de cette fonctionnalité sera sanctionné.\n\n**Q : "Je ne peux plus écrire dans les salons, que se passe-t-il ?"**\nR : Si vous ne pouvez plus écrire dans tous les salons publics, c''est que vous avez été sanctionné d''un mute. Un canal tribunal vous sera alors accessible pour vous expliquer avec la modération.\n\n**Q : "J''aimerai faire remonter un problème au niveau du serveur ou proposer des améliorations, qui dois-je contacter ?"**\nR : Pour éviter les messages privés et centraliser ces messages à la vue de tous, il faudra les poster dans le salon <#1036644757524451478> prévu à cet effet.\n\n**Q : "Un ami est banni et souhaite faire une demande de levée de bannissement, comment faire ?"**\nR : Afin de laisser une seconde chance aux membres bannis, nous avons mis en place un formulaire de levée de bannissement disponible à l''adresse https://moderation.ctrl-f.info\nLes conditions de levée y sont indiquées, ainsi que la mise en garde si le résultat de la demande est positif.'),
('0', 'rules_1', '📃 **__Règles générales__**\n\n0️⃣ - Vous devez respecter les Conditions Générales d''Utilisation de Discord. En effet, le serveur fait partie du programme Communauté, nous avons donc l''obligation de respecter et faire respecter ces CGU. Dans le but de garantir une modération efficace, sachez que l''ensemble des messages y compris ceux modifiés ou supprimés sont conservés indéfiniment dans des logs privés.\n\n1️⃣ - Chaque personne, indépendamment de son grade et de ses compétences mérite du respect. Aucun comportement néfaste, immature ou désobligeant ne sera toléré. De même, toute discrimination, racisme, harcèlement, promotion de haine, insultes sévères ou provocation à la suite d''un avertissement (message, vocal, pseudo ou encore photo de profil) ou tout autre propos pouvant aller à l''encontre d''une personne sont strictement interdits et sévèrement punis.\n\n2️⃣ - Vous êtes l''unique responsable de vos choix et de vos actions. En aucun cas un autre membre ne pourra être tenu responsable, ni le serveur et son équipe.\n\n3️⃣ - Afin de faciliter la communication, un effort sur votre écriture est demandé. Le langage SMS est proscrit, de même que le spam, le flood et l''abus de majuscules ou de caractères spéciaux. Il est à noter que l''informatique est un domaine dont les sources partagées sont majoritairement en anglais, si vous n''êtes pas à l''aise avec cette langue, nous vous conseillons d''utiliser un traducteur tel que Deepl (https://www.deepl.com/fr/translator).\n\n4️⃣ - Dans un souci de clarté, les caractères spéciaux en début ou dans le pseudo sont interdits, votre pseudo doit être composé uniquement de lettres permettant de vous mentionner en écrivant @pseudo. Notre bot scan automatiquement les pseudos et vous renommera le cas échéant. Vous devez également présenter une photo de profil convenable, les PP invisibles sont interdites.\n\n5️⃣ - Veuillez éviter les interventions inutiles qui n''apportent rien à la discussion. Les réactions sont acceptées si leur utilisation n''est pas abusive ou à l''encontre des règles précédentes. De même, merci de ne pas supprimer vos messages afin de garder une lisibilité dans les conversations.\n\n6️⃣ - Lorsque vous voulez partager un fichier ou logiciel, préférez donner le lien vers le site officiel ou toute autre source sûre plutôt que de l''envoyer directement. Nous ne remettons pas en doute votre bienveillance mais il n''est pas forcément possible de vérifier le contenu et d''en assurer la fiabilité auprès des autres membres.\n\n7️⃣ - Par précaution et pour différentes raisons, nous interdisons le double compte sur le serveur. Cela vaut un bannissement du compte le plus jeune, voir des 2 comptes en fonction de la situation.'),
('0', 'rules_2', '📨 **__Règles salons__**\n\n8️⃣ - Afin de vous permettre une discussion limpide, nous avons mis à votre disposition de nombreux salons de discussions dont les accès vous sont automatiquement donnés par le bot dans <id:customize>. Ainsi, veuillez lire attentivement le nom des salons du serveur et poster uniquement dans celui qui convient. Cet effort doit être fait afin de classer et de simplifier la navigation sur le serveur. Si vous avez un doute, le salon <#475254109386178581> est celui par défaut.\nEn aucun cas vous devez poster plusieurs fois votre problème dans les différents salons.\nPour les commandes du bot, veuillez les utiliser dans le salon approprié <#698938415286321183> lorsque cela est possible (hors commandes d''aide).\n\n9️⃣ - Tous sujets illégaux, frauduleux, politiques ou religieux sont interdits. De même, toutes les formes de publicité (liens de parrainage, invitation vers d''autres serveurs, etc) sont interdites SAUF autorisation au préalable de la modération. Tout message ne respectant pas cette règle sera supprimé et son auteur sanctionné.\n\n🇦 - Merci de ne pas ping les administrateurs, modérateurs et certifiés. Si vous avez une requête à soumettre, veuillez contacter la modération en privé. Tout abus sera sanctionné. Si vous connaissez une situation d''urgence, préférez contacter un professionnel.\n\n🇧 - Les opinions personnelles sur une marque ne sont pas tolérées lorsqu''il s''agit d''aider ou de débattre sur l''aspect technique d''un composant. En effet, seuls les arguments constructifs basés sur des sources de qualité seront acceptés dans le but de garder un espace sérieux et pertinent.'),
('0', 'rules_3', '📝 **__Règles entraide__**\n\n🇨 - L''utilisateur est le seul responsable d''une intervention sur son PC. Ni le serveur Discord ou son équipe ni aucun autre membre ne pourra être tenu responsable de l''aggravation ou de la génération d''un problème. Si vous souhaitez des garanties, nous vous prions de bien vouloir vous diriger vers un professionnel.\n\n🇩 - Afin que les autres membres puissent vous aider au mieux, veuillez être précis : une description du problème (messages d''erreurs, jeu/logiciel qui ne fonctionne pas, etc.) et des renseignements sur le système (configuration, version de Windows, optimisations effectuées etc.) ainsi que les manipulations effectuées avant que le problème ne survienne permettront de donner toutes les informations nécessaires. De même lorsque vous demandez de l''aide, veuillez avoir un accès au pc problématique.\n\n🇪 - Lorsque vous demandez de l''aide pour une configuration ou une upgrade, nous vous demandons de remplir un formulaire afin de connaître le plus précisément possible vos besoins et vos attentes. Si vous avez un doute ou une question sur l''un des points demandés, n''hésitez pas à nous le communiquer.\nDe même, les membres qui vous proposerons des solutions passent du temps à rechercher le meilleur rapport qualité/prix sur-mesure et optimisé à ce que vous avez indiqué, c''est pourquoi nous sanctionnerons tout abus et troll.\n\n🇫 - Seuls les sites sécurisés seront utilisés dans les propositions. Pour des raisons de responsabilité, ni l''occasion ni la vente entre membre n''est autorisé.\n\n🇬 - Afin de garder une bonne lisibilité des salons d''entraide, veuillez formuler des messages complets. De même, si votre message n''a pas été vu, préférez le citer via le bot plutôt que remplir un nouveau questionnaire.'),
('0', 'rules_4', '👮 **__Sanctions__**\n\nLes actions et sanctions que l''équipe de modération peut appliquer sont les suivantes :\n\n➡️ Le slowmode : si un salon est soumis à une trop grande activité, un temps d''attente entre chaque message peut être instauré afin de la canaliser.\n\n➡️ Le mute : l''ensemble des salons est alors en lecture seule, vous ne pouvez plus écrire à l''exception du salon médiation où vous pouvez entrer en communication avec le staff.\n\n➡️ L''avertissement : que vous recevez en privé via notre bot. Des précisions sur la raison et la partie du règlement enfreinte y sont jointes.\n\n➡️ Le bannissement : lorsque vous avez reçu 4 avertissements, ou que votre comportement a été trop néfaste, nous vous excluons du serveur avec une interdiction de revenir pour une durée déterminée ou non.\n\nHors situations exceptionnelles, si vous avez plusieurs mutes rapprochés ou que commettez une faute grave, vous serez sanctionné par un avertissement.\n\nSachez que l''équipe de modération se réserve le droit de sanctionner un comportement qui ne respecterait pas la bienséance et le savoir-vivre, même si celui-ci ne va pas à l''encontre de l''une des parties de ce présent règlement.\n\nIl est inutile de contester en privé une sanction à l''un des administrateurs ou l''un des modérateurs.'),
('0', 'ban_scam', '**Vous êtes à présent banni du serveur**\nVotre compte semble avoir été compromis. Pour votre sécurité, nous vous conseillons de changer vos mots de passe.\nSi vous estimez que cette sanction est illégitime, vous pouvez effectuer une demande de levée de bannissement que nous étudierons à l''adresse https://moderation.ctrl-f.info');

INSERT IGNORE INTO schema_migrations (version, name) VALUES (6, 'refonte_typescript');

SET SESSION sql_notes = @UB_PREVIOUS_SQL_NOTES;

-- Resume final lisible par un humain ou un script d'automatisation.
SELECT
    DATABASE() AS database_name,
    @USERBOT_GUILD_ID AS guild_id,
    (SELECT MAX(version) FROM schema_migrations) AS schema_version,
    (SELECT COUNT(*) FROM user_alerts) AS alerts,
    (SELECT COUNT(*) FROM custom_commands) AS commands,
    (SELECT COUNT(*) FROM message_templates) AS templates,
    (SELECT COUNT(*) FROM giveaways) AS giveaways,
    (SELECT COUNT(*) FROM poll_votes) AS votes,
    (SELECT COUNT(*) FROM spam_reports) AS spam_reports,
    0 AS legacy_objects_remaining,
    0 AS compatibility_views_remaining,
    0 AS external_tables_in_userbot;
