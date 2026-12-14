-- ============================================================================
-- FIXTURE DE TEST UNIQUEMENT : base `moderation` minimale pour la CI
--
-- La vraie base `moderation` est EXTERNE (partagée avec d'autres services) : son schéma n'est
-- pas géré par ce dépôt et ce fichier ne doit jamais être exécuté sur elle.
-- Il ne contient que les tables et colonnes lues ou écrites par le bot
-- (voir src/core/database/moderation_database.ts), pour les tests avec
-- USERBOT_TEST_MODERATION_DATABASE_URL.
--
-- Utilisation :
--   mariadb -u root -e "CREATE DATABASE moderation_test CHARACTER SET utf8mb4"
--   mariadb -u root moderation_test < config/BDD/test/moderation_test.sql
-- ============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS `bans_logs` (
  `discord_id` varchar(32) NOT NULL,
  `username` varchar(255) DEFAULT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `executor_id` varchar(32) DEFAULT NULL,
  `executor_username` varchar(255) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `timestamp` int(11) DEFAULT NULL, -- hypothèse du code (moderation_database.ts) : à aligner sur la vraie base
  KEY `idx_bans_logs_discord_id` (`discord_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `warnings_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `discord_id` varchar(32) NOT NULL,
  `username` varchar(255) DEFAULT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `executor_id` varchar(32) DEFAULT NULL,
  `executor_username` varchar(255) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `preuve` text DEFAULT NULL,
  `timestamp` int(11) DEFAULT NULL, -- hypothèse du code (moderation_database.ts) : à aligner sur la vraie base
  PRIMARY KEY (`id`),
  KEY `idx_warnings_logs_discord_id` (`discord_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `demandes_logs` (
  `discord_id` varchar(32) NOT NULL,
  KEY `idx_demandes_logs_discord_id` (`discord_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
