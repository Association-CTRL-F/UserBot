-- UserBot v27.0.2 - migration complète et idempotente de la base userbot uniquement
-- OBSOLÈTE : remplacé par config/BDD/migrate.sql (schéma v5). Conservé pour historique uniquement.
-- Exécution recommandée : mariadb -u USER -p NOM_BASE < config/BDD/migrate_all.sql
-- La base ciblée doit être sélectionnée avant l'exécution.
-- Ce script ne touche jamais aux bases moderation et urls_api.

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';
-- Peut être définie avant SOURCE ; '0' conserve une compatibilité mono-serveur.
SET @USERBOT_GUILD_ID = COALESCE(NULLIF(@USERBOT_GUILD_ID, ''), '0');

DELIMITER $$

DROP PROCEDURE IF EXISTS ub_assert_database$$
CREATE PROCEDURE ub_assert_database()
BEGIN
    IF DATABASE() IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Aucune base sélectionnée. Exécutez USE nom_de_la_base avant la migration.';
    END IF;
END$$
CALL ub_assert_database()$$
DROP PROCEDURE ub_assert_database$$

DROP PROCEDURE IF EXISTS ub_rename_table$$
CREATE PROCEDURE ub_rename_table(IN old_name VARCHAR(64), IN new_name VARCHAR(64))
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = DATABASE() AND table_name = old_name AND table_type = 'BASE TABLE'
    ) AND NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = DATABASE() AND table_name = new_name
    ) THEN
        SET @sql = CONCAT('RENAME TABLE `', REPLACE(old_name, '`', '``'), '` TO `', REPLACE(new_name, '`', '``'), '`');
        PREPARE statement FROM @sql;
        EXECUTE statement;
        DEALLOCATE PREPARE statement;
    END IF;
END$$

CALL ub_rename_table('alerts', 'legacy_alerts')$$
CALL ub_rename_table('cf', 'legacy_cf')$$
CALL ub_rename_table('commands', 'legacy_commands')$$
CALL ub_rename_table('forms', 'legacy_forms')$$
CALL ub_rename_table('giveaways', 'legacy_giveaways')$$
CALL ub_rename_table('mute', 'legacy_mute')$$
CALL ub_rename_table('reminders', 'legacy_reminders')$$
CALL ub_rename_table('spam_reports', 'legacy_spam_reports')$$
CALL ub_rename_table('vocal', 'legacy_vocal')$$
CALL ub_rename_table('votes', 'legacy_votes')$$
DROP PROCEDURE ub_rename_table$$

DELIMITER ;

-- Nettoyage des objets créés par erreur dans userbot par les versions v27.0.0/v27.0.1.
-- Les bases moderation et urls_api sont externes et ne sont jamais modifiées par ce script.
DROP VIEW IF EXISTS `keys`;
DROP TABLE IF EXISTS moderation_cases;
DROP TABLE IF EXISTS affiliate_keys;
DROP TABLE IF EXISTS bans_logs;
DROP TABLE IF EXISTS warnings_logs;
DROP TABLE IF EXISTS demandes_logs;

START TRANSACTION;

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
    trigger_text VARCHAR(255) NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    cooldown_seconds INT UNSIGNED NOT NULL DEFAULT 300,
    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_alert (guild_id, user_id, trigger_text),
    KEY idx_user_alerts_active (guild_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

COMMIT;

DELIMITER $$
DROP PROCEDURE IF EXISTS ub_migrate_legacy$$
CREATE PROCEDURE ub_migrate_legacy()
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_alerts') THEN
        INSERT IGNORE INTO user_alerts (id, guild_id, user_id, trigger_text)
        SELECT id, @USERBOT_GUILD_ID, discordID, LEFT(text, 255) FROM legacy_alerts;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_cf') THEN
        INSERT IGNORE INTO cf_profiles (id, guild_id, display_name, user_id, is_active)
        SELECT id, @USERBOT_GUILD_ID, pseudo, discordID, active FROM legacy_cf;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_commands') THEN
        INSERT IGNORE INTO custom_commands
            (id, guild_id, command_name, aliases, is_active, content, button_label, button_url, created_by, created_at, updated_by, updated_at, use_count)
        SELECT id, @USERBOT_GUILD_ID, name, aliases, active, content, textLinkButton, linkButton, author,
               CASE
                   WHEN createdAt REGEXP '^[0-9]{9,10}$' THEN FROM_UNIXTIME(CAST(createdAt AS UNSIGNED))
                   ELSE COALESCE(STR_TO_DATE(createdAt, '%Y-%m-%d %H:%i:%s'), CURRENT_TIMESTAMP(3))
               END,
               lastModificationBy,
               CASE
                   WHEN lastModificationAt REGEXP '^[0-9]{9,10}$' THEN FROM_UNIXTIME(CAST(lastModificationAt AS UNSIGNED))
                   ELSE STR_TO_DATE(lastModificationAt, '%Y-%m-%d %H:%i:%s')
               END,
               numberOfUses
        FROM legacy_commands;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_forms') THEN
        INSERT IGNORE INTO message_templates (id, guild_id, template_key, content)
        SELECT id, @USERBOT_GUILD_ID, name, content FROM legacy_forms;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_reminders') THEN
        INSERT IGNORE INTO reminders
            (id, guild_id, user_id, channel_id, content, due_at, delivery_type, status, attempts, next_attempt_at)
        SELECT id, @USERBOT_GUILD_ID, discordID, channel, reminder, FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED)),
               IF(private = 1, 'dm', 'channel'), 'pending', 0, FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED))
        FROM legacy_reminders WHERE CAST(timestampEnd AS UNSIGNED) > 0;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_mute') THEN
        INSERT INTO moderation_mutes (guild_id, user_id, starts_at, ends_at, status)
        SELECT @USERBOT_GUILD_ID, discordID, FROM_UNIXTIME(CAST(timestampStart AS UNSIGNED)), FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED)),
               IF(CAST(timestampEnd AS UNSIGNED) > UNIX_TIMESTAMP(), 'active', 'expired')
        FROM legacy_mute WHERE CAST(timestampEnd AS UNSIGNED) > 0
        ON DUPLICATE KEY UPDATE starts_at = VALUES(starts_at), ends_at = VALUES(ends_at), status = VALUES(status);
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_giveaways') THEN
        INSERT IGNORE INTO giveaways
            (id, guild_id, prize, winner_count, channel_id, duration_ms, host_user_id, message_id, excluded_user_ids,
             status, starts_at, ends_at, drawn_at)
        SELECT id, @USERBOT_GUILD_ID, prize, winnersCount, channel,
               CASE
                   -- Dans l'ancien schéma, timestampEnd contient une durée en ms
                   -- tant que le giveaway est en brouillon, puis un timestamp Unix
                   -- après son démarrage. Tous les calculs sont effectués en SIGNED
                   -- afin qu'un giveaway expiré ne provoque pas de sous-dépassement
                   -- BIGINT UNSIGNED sous MariaDB 10.4.
                   WHEN started = 0 AND timestampEnd REGEXP '^[0-9]+$'
                       THEN GREATEST(CAST(timestampEnd AS UNSIGNED), 60000)
                   WHEN started = 1 AND timestampEnd REGEXP '^[0-9]{9,10}$'
                       THEN CASE
                           WHEN CAST(timestampEnd AS SIGNED) > CAST(UNIX_TIMESTAMP() AS SIGNED)
                               THEN (CAST(timestampEnd AS SIGNED) - CAST(UNIX_TIMESTAMP() AS SIGNED)) * 1000
                           ELSE 60000
                       END
                   ELSE 60000
               END,
               hostedBy, messageId,
               CASE WHEN excludedIds IS NULL OR TRIM(excludedIds) = '' THEN JSON_ARRAY()
                    ELSE CONCAT('["', REPLACE(REPLACE(TRIM(excludedIds), ' ', ''), ',', '","'), '"]') END,
               CASE WHEN ended = 1 THEN 'ended' WHEN started = 1 THEN 'running' ELSE 'draft' END,
               IF(started = 1, CURRENT_TIMESTAMP(3), NULL),
               CASE
                   WHEN started = 1 AND timestampEnd REGEXP '^[0-9]{9,10}$'
                       THEN FROM_UNIXTIME(CAST(timestampEnd AS UNSIGNED))
                   ELSE NULL
               END,
               IF(ended = 1, CURRENT_TIMESTAMP(3), NULL)
        FROM legacy_giveaways;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_vocal') THEN
        INSERT IGNORE INTO temporary_voice_channels (id, guild_id, channel_id)
        SELECT id, @USERBOT_GUILD_ID, channelId FROM legacy_vocal;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_votes') THEN
        INSERT IGNORE INTO poll_votes (id, guild_id, message_id, user_id, choice, created_at, updated_at)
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
        FROM legacy_votes;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'legacy_spam_reports') THEN
        INSERT IGNORE INTO spam_reports
            (id, report_id, guild_id, user_id, report_message_id, sanction_type, status, created_at, handled_by, handled_at)
        SELECT id, report_id, guild_id, user_id, report_message_id, sanction_type, status,
               FROM_UNIXTIME(created_at), handled_by, FROM_UNIXTIME(handled_at)
        FROM legacy_spam_reports;
    END IF;
END$$
CALL ub_migrate_legacy()$$
DROP PROCEDURE ub_migrate_legacy$$
DELIMITER ;

-- Vues de compatibilité : permettent un déploiement sans coupure des anciens modules.
CREATE OR REPLACE VIEW alerts AS
SELECT id, user_id AS discordID, trigger_text AS text FROM user_alerts;

CREATE OR REPLACE VIEW cf AS
SELECT id, display_name AS pseudo, user_id AS discordID, is_active AS active FROM cf_profiles;

CREATE OR REPLACE VIEW commands AS
SELECT id, command_name AS name, aliases, is_active AS active, content,
       button_label AS textLinkButton, button_url AS linkButton, created_by AS author,
       created_at AS createdAt,
       updated_by AS lastModificationBy, updated_at AS lastModificationAt,
       use_count AS numberOfUses
FROM custom_commands;

CREATE OR REPLACE VIEW forms AS
SELECT id, template_key AS name, content FROM message_templates;

CREATE OR REPLACE VIEW mute AS
SELECT id, user_id AS discordID, UNIX_TIMESTAMP(starts_at) AS timestampStart, UNIX_TIMESTAMP(ends_at) AS timestampEnd
FROM moderation_mutes WHERE status IN ('active','processing');

CREATE OR REPLACE VIEW vocal AS
SELECT id, channel_id AS channelId FROM temporary_voice_channels;

CREATE OR REPLACE VIEW votes AS
SELECT id, message_id AS messageId, user_id AS memberId, choice AS vote,
       created_at AS createdAt,
       updated_at AS editedAt
FROM poll_votes;


INSERT INTO schema_migrations (version, name)
VALUES (2, 'full_refactor_separated_databases')
ON DUPLICATE KEY UPDATE name = VALUES(name), applied_at = CURRENT_TIMESTAMP(3);

-- Vérification de séparation : le résultat doit être 0.
SELECT COUNT(*) AS external_tables_in_userbot
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_name IN ('moderation_cases','affiliate_keys','bans_logs','warnings_logs','demandes_logs','keys');

-- Contrôles rapides après migration
SELECT version, name, applied_at FROM schema_migrations ORDER BY version;
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY table_type, table_name;
