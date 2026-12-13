-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Jun 30, 2026 at 01:08 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `userbot`
--

-- --------------------------------------------------------

--
-- Table structure for table `audit_events`
--

CREATE TABLE `audit_events` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) DEFAULT NULL,
  `actor_user_id` varchar(20) DEFAULT NULL,
  `event_type` varchar(100) NOT NULL,
  `target_type` varchar(50) DEFAULT NULL,
  `target_id` varchar(100) DEFAULT NULL,
  `correlation_id` varchar(36) DEFAULT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payload`)),
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `cf_profiles`
--

CREATE TABLE `cf_profiles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `display_name` varchar(100) NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `custom_commands`
--

CREATE TABLE `custom_commands` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `command_name` varchar(100) NOT NULL,
  `aliases` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `content` text NOT NULL,
  `button_label` varchar(100) DEFAULT NULL,
  `button_url` varchar(2048) DEFAULT NULL,
  `created_by` varchar(20) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_by` varchar(20) DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  `use_count` bigint(20) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `giveaways`
--

CREATE TABLE `giveaways` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `prize` varchar(255) NOT NULL,
  `winner_count` tinyint(3) UNSIGNED NOT NULL,
  `channel_id` varchar(20) NOT NULL,
  `duration_ms` bigint(20) UNSIGNED NOT NULL,
  `host_user_id` varchar(20) NOT NULL,
  `message_id` varchar(20) DEFAULT NULL,
  `excluded_user_ids` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`excluded_user_ids`)),
  `status` enum('draft','scheduled','running','drawing','ended','cancelled','failed') NOT NULL DEFAULT 'draft',
  `scheduled_at` datetime(3) DEFAULT NULL,
  `starts_at` datetime(3) DEFAULT NULL,
  `ends_at` datetime(3) DEFAULT NULL,
  `drawn_at` datetime(3) DEFAULT NULL,
  `failure_reason` varchar(1000) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `giveaway_winners`
--

CREATE TABLE `giveaway_winners` (
  `giveaway_id` bigint(20) UNSIGNED NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `position` tinyint(3) UNSIGNED NOT NULL,
  `selected_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `guild_settings`
--

CREATE TABLE `guild_settings` (
  `guild_id` varchar(20) NOT NULL,
  `setting_key` varchar(100) NOT NULL,
  `setting_value` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`setting_value`)),
  `updated_by` varchar(20) DEFAULT NULL,
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `message_templates`
--

CREATE TABLE `message_templates` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `template_key` varchar(100) NOT NULL,
  `content` mediumtext NOT NULL,
  `updated_by` varchar(20) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `moderation_mutes`
--

CREATE TABLE `moderation_mutes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `moderator_user_id` varchar(20) DEFAULT NULL,
  `reason` varchar(1000) DEFAULT NULL,
  `starts_at` datetime(3) NOT NULL,
  `ends_at` datetime(3) NOT NULL,
  `status` enum('active','processing','expired','revoked','failed') NOT NULL DEFAULT 'active',
  `last_error` varchar(1000) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `poll_votes`
--

CREATE TABLE `poll_votes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `message_id` varchar(20) NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `choice` enum('yes','wait','no') NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `reminders`
--

CREATE TABLE `reminders` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `channel_id` varchar(20) DEFAULT NULL,
  `content` varchar(1500) NOT NULL,
  `due_at` datetime(3) NOT NULL,
  `delivery_type` enum('dm','channel') NOT NULL DEFAULT 'dm',
  `recurrence_seconds` bigint(20) UNSIGNED DEFAULT NULL,
  `status` enum('pending','processing','failed','dead','sent','cancelled') NOT NULL DEFAULT 'pending',
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `next_attempt_at` datetime(3) DEFAULT NULL,
  `last_error` varchar(1000) DEFAULT NULL,
  `sent_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `schema_migrations`
--

CREATE TABLE `schema_migrations` (
  `version` int(10) UNSIGNED NOT NULL,
  `name` varchar(255) NOT NULL,
  `applied_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `schema_migrations`
--
-- Le bot refuse de démarrer si MAX(version) < 2 : ce dump correspond au schéma
-- produit par config/BDD/migrate.sql (v5).
--

INSERT INTO `schema_migrations` (`version`, `name`) VALUES
(5, 'complete_clean_migration_mariadb104');

-- --------------------------------------------------------

--
-- Table structure for table `spam_reports`
--

CREATE TABLE `spam_reports` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `report_id` varchar(64) NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `report_message_id` varchar(20) DEFAULT NULL,
  `sanction_type` varchar(32) NOT NULL DEFAULT 'none',
  `status` varchar(32) NOT NULL DEFAULT 'pending',
  `score` decimal(6,3) DEFAULT NULL,
  `explanation` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`explanation`)),
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `handled_by` varchar(20) DEFAULT NULL,
  `handled_at` datetime(3) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `temporary_voice_channels`
--

CREATE TABLE `temporary_voice_channels` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `channel_id` varchar(20) NOT NULL,
  `owner_user_id` varchar(20) DEFAULT NULL,
  `paired_text_channel_id` varchar(20) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `user_alerts`
--

CREATE TABLE `user_alerts` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `user_id` varchar(20) NOT NULL,
  `trigger_text` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `cooldown_seconds` int(10) UNSIGNED NOT NULL DEFAULT 300,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `audit_events`
--
ALTER TABLE `audit_events`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_audit_guild_created` (`guild_id`,`created_at`),
  ADD KEY `idx_audit_correlation` (`correlation_id`);

--
-- Indexes for table `cf_profiles`
--
ALTER TABLE `cf_profiles`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_cf_user_active` (`guild_id`,`user_id`,`is_active`);

--
-- Indexes for table `custom_commands`
--
ALTER TABLE `custom_commands`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_custom_command` (`guild_id`,`command_name`);
ALTER TABLE `custom_commands` ADD FULLTEXT KEY `ft_custom_commands` (`command_name`,`content`);

--
-- Indexes for table `giveaways`
--
ALTER TABLE `giveaways`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_giveaways_due` (`status`,`ends_at`),
  ADD KEY `idx_giveaways_guild` (`guild_id`,`status`);

--
-- Indexes for table `giveaway_winners`
--
ALTER TABLE `giveaway_winners`
  ADD PRIMARY KEY (`giveaway_id`,`user_id`);

--
-- Indexes for table `guild_settings`
--
ALTER TABLE `guild_settings`
  ADD PRIMARY KEY (`guild_id`,`setting_key`);

--
-- Indexes for table `message_templates`
--
ALTER TABLE `message_templates`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_message_template` (`guild_id`,`template_key`);

--
-- Indexes for table `moderation_mutes`
--
ALTER TABLE `moderation_mutes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_active_mute_user` (`guild_id`,`user_id`),
  ADD KEY `idx_mutes_due` (`status`,`ends_at`);

--
-- Indexes for table `poll_votes`
--
ALTER TABLE `poll_votes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_poll_vote` (`message_id`,`user_id`),
  ADD KEY `idx_poll_choice` (`message_id`,`choice`);

--
-- Indexes for table `reminders`
--
ALTER TABLE `reminders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_reminders_due` (`status`,`next_attempt_at`,`due_at`),
  ADD KEY `idx_reminders_user` (`guild_id`,`user_id`,`status`);

--
-- Indexes for table `schema_migrations`
--
ALTER TABLE `schema_migrations`
  ADD PRIMARY KEY (`version`);

--
-- Indexes for table `spam_reports`
--
ALTER TABLE `spam_reports`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_spam_report_id` (`report_id`),
  ADD KEY `idx_spam_reports_status` (`guild_id`,`status`,`created_at`);

--
-- Indexes for table `temporary_voice_channels`
--
ALTER TABLE `temporary_voice_channels`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_temp_voice_channel` (`channel_id`);

--
-- Indexes for table `user_alerts`
--
ALTER TABLE `user_alerts`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_user_alert` (`guild_id`,`user_id`,`trigger_text`),
  ADD KEY `idx_user_alerts_active` (`guild_id`,`is_active`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_events`
--
ALTER TABLE `audit_events`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `cf_profiles`
--
ALTER TABLE `cf_profiles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `custom_commands`
--
ALTER TABLE `custom_commands`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `giveaways`
--
ALTER TABLE `giveaways`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `message_templates`
--
ALTER TABLE `message_templates`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `moderation_mutes`
--
ALTER TABLE `moderation_mutes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `poll_votes`
--
ALTER TABLE `poll_votes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `reminders`
--
ALTER TABLE `reminders`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `spam_reports`
--
ALTER TABLE `spam_reports`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `temporary_voice_channels`
--
ALTER TABLE `temporary_voice_channels`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `user_alerts`
--
ALTER TABLE `user_alerts`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `giveaway_winners`
--
ALTER TABLE `giveaway_winners`
  ADD CONSTRAINT `fk_giveaway_winners_giveaway` FOREIGN KEY (`giveaway_id`) REFERENCES `giveaways` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
