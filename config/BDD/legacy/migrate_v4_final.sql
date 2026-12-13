-- UserBot v27.0.3 - migration finale vers le nouveau schema uniquement
-- OBSOLÈTE : remplacé par config/BDD/migrate.sql (schéma v5). Conservé pour historique uniquement.
-- Exécution recommandée : mariadb -u USER -p NOM_BASE < config/BDD/migrate_all.sql
-- La base ciblée doit être sélectionnée avant l'exécution.
-- Ce script ne touche jamais aux bases moderation et urls_api.
-- Les anciennes tables sont supprimees uniquement apres validation ligne par ligne.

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
          AND BINARY n.display_name = BINARY l.pseudo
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
          AND BINARY n.command_name = BINARY l.name
          AND (BINARY n.aliases <=> BINARY l.aliases)
          AND n.is_active = l.active
          AND BINARY n.content = BINARY l.content
          AND (BINARY n.button_label <=> BINARY l.textLinkButton)
          AND (BINARY n.button_url <=> BINARY l.linkButton)
          AND BINARY n.created_by = BINARY l.author
          AND (BINARY n.updated_by <=> BINARY l.lastModificationBy)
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
          AND BINARY n.template_key = BINARY l.name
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
          AND BINARY n.content = BINARY l.reminder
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
          AND n.winner_count = l.winnersCount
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

-- Trace durable de la migration avant suppression des sources historiques.
INSERT INTO audit_events (
    guild_id,
    actor_user_id,
    event_type,
    target_type,
    target_id,
    payload
)
VALUES (
    @USERBOT_GUILD_ID,
    NULL,
    'database_migration_completed',
    'database',
    DATABASE(),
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

INSERT INTO schema_migrations (version, name)
VALUES (3, 'final_schema_without_legacy_tables')
ON DUPLICATE KEY UPDATE name = VALUES(name), applied_at = CURRENT_TIMESTAMP(3);

INSERT INTO schema_migrations (version, name)
VALUES (4, 'native_schema_queries_and_binary_alerts')
ON DUPLICATE KEY UPDATE name = VALUES(name), applied_at = CURRENT_TIMESTAMP(3);

-- Supprime uniquement les anciennes vues de compatibilite, jamais les nouvelles tables.
DELIMITER $$
DROP PROCEDURE IF EXISTS ub_drop_compatibility_view$$
CREATE PROCEDURE ub_drop_compatibility_view(IN object_name VARCHAR(64))
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.tables
        WHERE table_schema = DATABASE()
          AND table_name = object_name
          AND table_type = 'VIEW'
    ) THEN
        SET @sql = CONCAT('DROP VIEW `', REPLACE(object_name, '`', '``'), '`');
        PREPARE statement FROM @sql;
        EXECUTE statement;
        DEALLOCATE PREPARE statement;
    END IF;
END$$
CALL ub_drop_compatibility_view('alerts')$$
CALL ub_drop_compatibility_view('cf')$$
CALL ub_drop_compatibility_view('commands')$$
CALL ub_drop_compatibility_view('forms')$$
CALL ub_drop_compatibility_view('mute')$$
CALL ub_drop_compatibility_view('vocal')$$
CALL ub_drop_compatibility_view('votes')$$
DROP PROCEDURE ub_drop_compatibility_view$$
DELIMITER ;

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

-- Controle final : les deux resultats doivent etre egaux a 0.
SELECT COUNT(*) AS legacy_objects_remaining
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_name LIKE 'legacy\_%' ESCAPE '\\';

SELECT COUNT(*) AS compatibility_views_remaining
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_type = 'VIEW'
  AND table_name IN ('alerts','cf','commands','forms','mute','vocal','votes');

SELECT COUNT(*) AS external_tables_in_userbot
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_name IN ('moderation_cases','affiliate_keys','bans_logs','warnings_logs','demandes_logs','keys');

SELECT version, name, applied_at
FROM schema_migrations
ORDER BY version;
