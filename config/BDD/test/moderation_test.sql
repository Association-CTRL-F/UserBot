-- ============================================================================
-- FIXTURE DE TEST UNIQUEMENT : base `moderation` pour la CI et les tests locaux
--
-- La vraie base `moderation` est EXTERNE (partagée avec d'autres services) : son schéma n'est
-- pas géré par ce dépôt et ce fichier ne doit jamais être exécuté sur elle.
-- Les CREATE TABLE ci-dessous sont recopiés à l'identique de la base réelle (relevé du
-- 2026-12-14, MariaDB 10.4), pour que les tests vérifient le code contre le vrai schéma
-- (voir src/core/database/moderation_database.ts), avec USERBOT_TEST_MODERATION_DATABASE_URL.
--
-- Utilisation :
--   mariadb -u root -e "CREATE DATABASE moderation_test CHARACTER SET utf8mb4"
--   mariadb -u root moderation_test < config/BDD/test/moderation_test.sql
-- ============================================================================

SET NAMES utf8mb4;

CREATE TABLE `bans_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `discord_id` varchar(20) NOT NULL,
  `username` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `executor_id` varchar(20) DEFAULT NULL,
  `executor_username` varchar(255) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `timestamp` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `warnings_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `discord_id` varchar(255) NOT NULL,
  `username` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `executor_id` varchar(255) NOT NULL,
  `executor_username` varchar(255) NOT NULL,
  `reason` text NOT NULL,
  `preuve` text DEFAULT NULL,
  `timestamp` varchar(255) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE `demandes_logs` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `discord_id` varchar(20) NOT NULL,
  `username` varchar(255) NOT NULL,
  `avatar` varchar(255) DEFAULT NULL,
  `ban_reason_discord` text DEFAULT NULL,
  `ban_reason` text NOT NULL,
  `why_unban` text NOT NULL,
  `executor_id` varchar(255) NOT NULL,
  `executor_username` varchar(255) NOT NULL,
  `decision_type` varchar(255) NOT NULL,
  `comment_public` text DEFAULT NULL,
  `comment_private` text DEFAULT NULL,
  `ban_timestamp` int(11) DEFAULT NULL,
  `demande_timestamp` int(11) NOT NULL,
  `timestamp` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
