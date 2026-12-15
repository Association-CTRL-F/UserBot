-- ============================================================================
-- USERBOT - MISE A JOUR DU SCHEMA D'UNE BASE EXISTANTE
-- Compatible MariaDB 10.4+
--
-- Une base neuve s'installe avec config/BDD/userbot.sql (schema complet, v7).
-- Ce fichier fait evoluer une base deja installee : il exige au moins la v7,
-- puis applique dans l'ordre les versions qui lui manquent. Il est rejouable :
-- chaque section verifie l'etat reel de la base (information_schema) avant
-- d'agir et enregistre sa version dans schema_migrations.
--
-- Perimetre strict : la base selectionnee uniquement. Les bases moderation et
-- urls_api ne sont jamais lues ni modifiees.
--
-- Utilisation :
--   mariadb -u USER -p BASE_USERBOT < config/BDD/migrate.sql
--
-- Ajouter une version N :
--   1. ecrire en fin de fichier une section "SCHEMA VN", rejouable, terminee par
--      INSERT IGNORE INTO schema_migrations (version, name) VALUES (N, '...');
--   2. reporter le meme schema dans userbot.sql (avec la ligne de version) ;
--   3. passer MIN_SCHEMA_VERSION a N (src/core/database/min_schema_version.ts).
-- Si des donnees existantes peuvent etre ambigues, la section s'arrete avant
-- toute ecriture et liste les conflits : jamais d'arbitrage silencieux.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';
SET SESSION sql_mode = 'STRICT_TRANS_TABLES,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- Version du schema initial (userbot.sql) : plus ancienne version prise en charge.
SET @UB_BASELINE_VERSION = 7;

DELIMITER $$

CREATE OR REPLACE PROCEDURE ub_assert_baseline()
BEGIN
    IF DATABASE() IS NULL OR DATABASE() = '' THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Aucune base selectionnee. Executez USE userbot avant ce script.';
    END IF;

    IF LOWER(DATABASE()) IN ('moderation', 'urls_api') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Base interdite : ce script doit uniquement etre execute dans la base UserBot.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema = DATABASE() AND table_name = 'schema_migrations'
    ) THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Table schema_migrations absente : installez la base avec config/BDD/userbot.sql.';
    END IF;

    IF COALESCE((SELECT MAX(version) FROM schema_migrations), 0) < @UB_BASELINE_VERSION THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Schema anterieur a la v7 : non pris en charge par ce script.';
    END IF;
END$$

CALL ub_assert_baseline()$$
DROP PROCEDURE ub_assert_baseline$$
DELIMITER ;

-- Modeles par defaut globaux (guild_id = '0') : un modele propre au serveur les remplace.
-- INSERT IGNORE : un modele deja modifie n'est jamais ecrase.
INSERT IGNORE INTO message_templates (guild_id, template_key, content) VALUES
('0', 'ban_scam', '**Vous êtes à présent banni du serveur**\nVotre compte semble avoir été compromis. Pour votre sécurité, nous vous conseillons de changer vos mots de passe.\nSi vous estimez que cette sanction est illégitime, vous pouvez effectuer une demande de levée de bannissement que nous étudierons à l''adresse https://moderation.ctrl-f.info');

-- ============================================================================
-- Les sections des versions posterieures a la v7 viennent ici, dans l'ordre.
-- ============================================================================

-- Resume final lisible par un humain ou un script d'automatisation.
SELECT
    DATABASE() AS database_name,
    (SELECT MAX(version) FROM schema_migrations) AS schema_version;
