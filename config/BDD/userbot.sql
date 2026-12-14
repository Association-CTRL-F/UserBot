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

-- --------------------------------------------------------

--
-- Table structure for table `custom_command_triggers`
--

CREATE TABLE `custom_command_triggers` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `command_id` bigint(20) UNSIGNED NOT NULL,
  `trigger_name` varchar(100) NOT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `custom_commands`
--

CREATE TABLE `custom_commands` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL DEFAULT '0',
  `command_name` varchar(100) NOT NULL,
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
  `status` enum('draft','running','drawing','ended','cancelled','failed') NOT NULL DEFAULT 'draft',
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

-- --------------------------------------------------------

--
-- Table structure for table `join_ban_prompts`
--

CREATE TABLE `join_ban_prompts` (
  `message_id` varchar(20) NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `channel_id` varchar(20) NOT NULL,
  `user_id` varchar(20) NOT NULL,
  `status` enum('watching','confirming','done','expired') NOT NULL DEFAULT 'watching',
  `selected_emoji` varchar(100) DEFAULT NULL,
  `moderator_user_id` varchar(20) DEFAULT NULL,
  `expires_at` datetime(3) NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `message_report_reporters`
--

CREATE TABLE `message_report_reporters` (
  `report_id` bigint(20) UNSIGNED NOT NULL,
  `reporter_user_id` varchar(20) NOT NULL,
  `source` enum('reaction','context_menu') NOT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `message_reports`
--

CREATE TABLE `message_reports` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `message_id` varchar(20) NOT NULL,
  `channel_id` varchar(20) NOT NULL,
  `author_user_id` varchar(20) NOT NULL,
  `report_message_id` varchar(20) DEFAULT NULL,
  `status` enum('open','deleted','closed') NOT NULL DEFAULT 'open',
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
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
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `next_attempt_at` datetime(3) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3),
  `active_user_id` varchar(20) GENERATED ALWAYS AS (if(`status` in ('active','processing'),`user_id`,NULL)) PERSISTENT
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
-- Le bot refuse de démarrer si MAX(version) < 6 (MIN_SCHEMA_VERSION) : ce dump correspond au schéma
-- produit par config/BDD/migrate.sql (v6).
--

INSERT INTO `schema_migrations` (`version`, `name`) VALUES
(6, 'refonte_typescript');

-- --------------------------------------------------------

--
-- Table structure for table `scheduled_tasks`
--

CREATE TABLE `scheduled_tasks` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `guild_id` varchar(20) NOT NULL,
  `task_type` enum('slowmode_end','join_role_removal') NOT NULL,
  `target_id` varchar(20) NOT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payload`)),
  `due_at` datetime(3) NOT NULL,
  `status` enum('pending','processing','failed') NOT NULL DEFAULT 'pending',
  `attempts` tinyint(3) UNSIGNED NOT NULL DEFAULT 0,
  `next_attempt_at` datetime(3) DEFAULT NULL,
  `last_error` varchar(1000) DEFAULT NULL,
  `created_at` datetime(3) NOT NULL DEFAULT current_timestamp(3),
  `updated_at` datetime(3) NOT NULL DEFAULT current_timestamp(3) ON UPDATE current_timestamp(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
-- Indexes for table `custom_command_triggers`
--
ALTER TABLE `custom_command_triggers`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_custom_command_trigger` (`guild_id`,`trigger_name`),
  ADD KEY `idx_custom_command_triggers_command` (`command_id`);

--
-- Indexes for table `custom_commands`
--
ALTER TABLE `custom_commands`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_custom_command` (`guild_id`,`command_name`);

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
-- Indexes for table `join_ban_prompts`
--
ALTER TABLE `join_ban_prompts`
  ADD PRIMARY KEY (`message_id`),
  ADD KEY `idx_join_ban_prompts_due` (`status`,`expires_at`),
  ADD KEY `idx_join_ban_prompts_user` (`guild_id`,`user_id`);

--
-- Indexes for table `message_report_reporters`
--
ALTER TABLE `message_report_reporters`
  ADD PRIMARY KEY (`report_id`,`reporter_user_id`);

--
-- Indexes for table `message_reports`
--
ALTER TABLE `message_reports`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_message_report_message` (`message_id`),
  ADD KEY `idx_message_reports_status` (`guild_id`,`status`,`created_at`);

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
  ADD UNIQUE KEY `uq_active_mute_member` (`guild_id`,`active_user_id`),
  ADD KEY `idx_mutes_due` (`status`,`ends_at`),
  ADD KEY `idx_mutes_member` (`guild_id`,`user_id`);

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
-- Indexes for table `scheduled_tasks`
--
ALTER TABLE `scheduled_tasks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_scheduled_task` (`guild_id`,`task_type`,`target_id`),
  ADD KEY `idx_scheduled_tasks_due` (`status`,`next_attempt_at`,`due_at`);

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
-- AUTO_INCREMENT for table `custom_command_triggers`
--
ALTER TABLE `custom_command_triggers`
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
-- AUTO_INCREMENT for table `message_reports`
--
ALTER TABLE `message_reports`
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
-- AUTO_INCREMENT for table `scheduled_tasks`
--
ALTER TABLE `scheduled_tasks`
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
-- Constraints for table `custom_command_triggers`
--
ALTER TABLE `custom_command_triggers`
  ADD CONSTRAINT `fk_custom_command_triggers_command` FOREIGN KEY (`command_id`) REFERENCES `custom_commands` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `giveaway_winners`
--
ALTER TABLE `giveaway_winners`
  ADD CONSTRAINT `fk_giveaway_winners_giveaway` FOREIGN KEY (`giveaway_id`) REFERENCES `giveaways` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `message_report_reporters`
--
ALTER TABLE `message_report_reporters`
  ADD CONSTRAINT `fk_message_report_reporters_report` FOREIGN KEY (`report_id`) REFERENCES `message_reports` (`id`) ON DELETE CASCADE;
--
-- Dumping data for table `message_templates`
--
-- Modèles par défaut globaux (guild_id = '0') : un modèle propre au serveur les remplace.
-- INSERT IGNORE : ne jamais écraser un modèle déjà modifié.
--

INSERT IGNORE INTO `message_templates` (`guild_id`, `template_key`, `content`) VALUES
('0', 'bvn', '## Bienvenue sur le serveur d''Entraide informatique !\n\nPremière communauté francophone d''entraide et de conseils informatique !\nVenez apprendre et partager vos connaissances.\n\nDe l''informatique à la mécanique, tout en passant par des évènements rassemblant différentes communautés de passionnés, notre serveur offre un vaste choix de domaines de compétences, et vous laisse la possibilité d''interagir uniquement avec ce que vous préférez.\n\nℹ️ **__INFOS PRATIQUES__**\n\nUne fois le règlement validé, vous pouvez définir vos accès selon vos envies. Pour cela il faut vous rendre tout en haut de la liste des salons, dans l''onglet <id:customize>. Vous pourrez ainsi choisir les rôles que vous souhaitez !\n\nN''hésitez pas également à visiter notre <id:guide> ainsi que notre <#768173879087726643> pour obtenir des réponses à vos questions sur le serveur.\n\n📌 **__SUIVRE CAPET__**\n\n<:youtube:1095475065463783576> [YouTube](https://youtube.com/capetlevrai)\n<:twitch:1095475093104246944> [Twitch](https://twitch.tv/capetlevrai)\n<:x_twitter:1167515658494427267> [X](https://x.com/capetlevrai)'),
('0', 'faq_1', '🛡️ **__Les différents rôles du staff__**\n\n<@&475406297127452673> - Leaders de l''équipe de modération. Ils veillent à acter des décisions proposées par l''équipe de modération mais aussi l''équipe de certifiés ainsi que de trancher en cas d''indécisions. Ils s''occupent du serveur et de son fonctionnement.\n\n<@&475410429347233792> - Ils représentent l''image de la modération du Discord, tant au sein du serveur qu''à l''extérieur. Ils doivent faire preuve d''impartialité dans les échanges et veiller au bon fonctionnement du Discord. Ils s''occupent de la gestion quotidienne et sanctionnent lorsqu''il y a besoin.\n\n<@&475412267844894722> - Ils représentent l''image de la qualité technique du Discord, tant au sein du serveur qu''à l''extérieur. Ils peuvent modérer en cas de problème mineur ou d''absence de modérateur. Ils s''occupent quotidiennement de l''aspect technique des diverses catégories.\n\n<@&481551733097627652> - Ils font parti des membres qui sortent du lot par leur volonté d''aider et de faire du serveur un lieu de partage. Ils n''ont pas nécessairement des compétences poussées mais ils sont volontaires et actifs.\n\n<@&768221452008554516> - Il s''agit des membres les plus actifs et qui respectent le règlement.\n\n<@&615976083908591764> - Il s''agit des membres qui ont boosté le serveur via leur abonnement Nitro. Merci à eux !\n\n<@&476445477039112218> - Il s''agit des membres sanctionnés, ils ne peuvent plus écrire dans l''ensemble des salons, excepté le salon médiation, afin de pouvoir communiquer exclusivement avec l''équipe de modération.'),
('0', 'faq_2', '❔ **__Les questions courantes__**\n\n**Q : "Je n''ai pas accès à tous les salons, est-ce normal ?"**\nR : Vous avez accès au salon <id:customize> qui vous permet de sélectionner les catégories supplémentaires qui vous intéressent !\n\n**Q : "Un membre a un comportement inapproprié, que puis-je faire ?"**\nR : Afin de faciliter la modération, nous avons mis en place un système de signalements, il vous suffit de réagir à un message allant à l''encontre des règles avec 🚨 ou en réalisant un clic droit > "Apps" > "signaler". Bien sûr, tout abus de cette fonctionnalité sera sanctionné.\n\n**Q : "Je ne peux plus écrire dans les salons, que se passe-t-il ?"**\nR : Si vous ne pouvez plus écrire dans tous les salons publics, c''est que vous avez été sanctionné d''un mute. Un canal tribunal vous sera alors accessible pour vous expliquer avec la modération.\n\n**Q : "J''aimerai faire remonter un problème au niveau du serveur ou proposer des améliorations, qui dois-je contacter ?"**\nR : Pour éviter les messages privés et centraliser ces messages à la vue de tous, il faudra les poster dans le salon <#1036644757524451478> prévu à cet effet.\n\n**Q : "Un ami est banni et souhaite faire une demande de levée de bannissement, comment faire ?"**\nR : Afin de laisser une seconde chance aux membres bannis, nous avons mis en place un formulaire de levée de bannissement disponible à l''adresse https://moderation.ctrl-f.info\nLes conditions de levée y sont indiquées, ainsi que la mise en garde si le résultat de la demande est positif.'),
('0', 'rules_1', '📃 **__Règles générales__**\n\n0️⃣ - Vous devez respecter les Conditions Générales d''Utilisation de Discord. En effet, le serveur fait partie du programme Communauté, nous avons donc l''obligation de respecter et faire respecter ces CGU. Dans le but de garantir une modération efficace, sachez que l''ensemble des messages y compris ceux modifiés ou supprimés sont conservés indéfiniment dans des logs privés.\n\n1️⃣ - Chaque personne, indépendamment de son grade et de ses compétences mérite du respect. Aucun comportement néfaste, immature ou désobligeant ne sera toléré. De même, toute discrimination, racisme, harcèlement, promotion de haine, insultes sévères ou provocation à la suite d''un avertissement (message, vocal, pseudo ou encore photo de profil) ou tout autre propos pouvant aller à l''encontre d''une personne sont strictement interdits et sévèrement punis.\n\n2️⃣ - Vous êtes l''unique responsable de vos choix et de vos actions. En aucun cas un autre membre ne pourra être tenu responsable, ni le serveur et son équipe.\n\n3️⃣ - Afin de faciliter la communication, un effort sur votre écriture est demandé. Le langage SMS est proscrit, de même que le spam, le flood et l''abus de majuscules ou de caractères spéciaux. Il est à noter que l''informatique est un domaine dont les sources partagées sont majoritairement en anglais, si vous n''êtes pas à l''aise avec cette langue, nous vous conseillons d''utiliser un traducteur tel que Deepl (https://www.deepl.com/fr/translator).\n\n4️⃣ - Dans un souci de clarté, les caractères spéciaux en début ou dans le pseudo sont interdits, votre pseudo doit être composé uniquement de lettres permettant de vous mentionner en écrivant @pseudo. Notre bot scan automatiquement les pseudos et vous renommera le cas échéant. Vous devez également présenter une photo de profil convenable, les PP invisibles sont interdites.\n\n5️⃣ - Veuillez éviter les interventions inutiles qui n''apportent rien à la discussion. Les réactions sont acceptées si leur utilisation n''est pas abusive ou à l''encontre des règles précédentes. De même, merci de ne pas supprimer vos messages afin de garder une lisibilité dans les conversations.\n\n6️⃣ - Lorsque vous voulez partager un fichier ou logiciel, préférez donner le lien vers le site officiel ou toute autre source sûre plutôt que de l''envoyer directement. Nous ne remettons pas en doute votre bienveillance mais il n''est pas forcément possible de vérifier le contenu et d''en assurer la fiabilité auprès des autres membres.\n\n7️⃣ - Par précaution et pour différentes raisons, nous interdisons le double compte sur le serveur. Cela vaut un bannissement du compte le plus jeune, voir des 2 comptes en fonction de la situation.'),
('0', 'rules_2', '📨 **__Règles salons__**\n\n8️⃣ - Afin de vous permettre une discussion limpide, nous avons mis à votre disposition de nombreux salons de discussions dont les accès vous sont automatiquement donnés par le bot dans <id:customize>. Ainsi, veuillez lire attentivement le nom des salons du serveur et poster uniquement dans celui qui convient. Cet effort doit être fait afin de classer et de simplifier la navigation sur le serveur. Si vous avez un doute, le salon <#475254109386178581> est celui par défaut.\nEn aucun cas vous devez poster plusieurs fois votre problème dans les différents salons.\nPour les commandes du bot, veuillez les utiliser dans le salon approprié <#698938415286321183> lorsque cela est possible (hors commandes d''aide).\n\n9️⃣ - Tous sujets illégaux, frauduleux, politiques ou religieux sont interdits. De même, toutes les formes de publicité (liens de parrainage, invitation vers d''autres serveurs, etc) sont interdites SAUF autorisation au préalable de la modération. Tout message ne respectant pas cette règle sera supprimé et son auteur sanctionné.\n\n🇦 - Merci de ne pas ping les administrateurs, modérateurs et certifiés. Si vous avez une requête à soumettre, veuillez contacter la modération en privé. Tout abus sera sanctionné. Si vous connaissez une situation d''urgence, préférez contacter un professionnel.\n\n🇧 - Les opinions personnelles sur une marque ne sont pas tolérées lorsqu''il s''agit d''aider ou de débattre sur l''aspect technique d''un composant. En effet, seuls les arguments constructifs basés sur des sources de qualité seront acceptés dans le but de garder un espace sérieux et pertinent.'),
('0', 'rules_3', '📝 **__Règles entraide__**\n\n🇨 - L''utilisateur est le seul responsable d''une intervention sur son PC. Ni le serveur Discord ou son équipe ni aucun autre membre ne pourra être tenu responsable de l''aggravation ou de la génération d''un problème. Si vous souhaitez des garanties, nous vous prions de bien vouloir vous diriger vers un professionnel.\n\n🇩 - Afin que les autres membres puissent vous aider au mieux, veuillez être précis : une description du problème (messages d''erreurs, jeu/logiciel qui ne fonctionne pas, etc.) et des renseignements sur le système (configuration, version de Windows, optimisations effectuées etc.) ainsi que les manipulations effectuées avant que le problème ne survienne permettront de donner toutes les informations nécessaires. De même lorsque vous demandez de l''aide, veuillez avoir un accès au pc problématique.\n\n🇪 - Lorsque vous demandez de l''aide pour une configuration ou une upgrade, nous vous demandons de remplir un formulaire afin de connaître le plus précisément possible vos besoins et vos attentes. Si vous avez un doute ou une question sur l''un des points demandés, n''hésitez pas à nous le communiquer.\nDe même, les membres qui vous proposerons des solutions passent du temps à rechercher le meilleur rapport qualité/prix sur-mesure et optimisé à ce que vous avez indiqué, c''est pourquoi nous sanctionnerons tout abus et troll.\n\n🇫 - Seuls les sites sécurisés seront utilisés dans les propositions. Pour des raisons de responsabilité, ni l''occasion ni la vente entre membre n''est autorisé.\n\n🇬 - Afin de garder une bonne lisibilité des salons d''entraide, veuillez formuler des messages complets. De même, si votre message n''a pas été vu, préférez le citer via le bot plutôt que remplir un nouveau questionnaire.'),
('0', 'rules_4', '👮 **__Sanctions__**\n\nLes actions et sanctions que l''équipe de modération peut appliquer sont les suivantes :\n\n➡️ Le slowmode : si un salon est soumis à une trop grande activité, un temps d''attente entre chaque message peut être instauré afin de la canaliser.\n\n➡️ Le mute : l''ensemble des salons est alors en lecture seule, vous ne pouvez plus écrire à l''exception du salon médiation où vous pouvez entrer en communication avec le staff.\n\n➡️ L''avertissement : que vous recevez en privé via notre bot. Des précisions sur la raison et la partie du règlement enfreinte y sont jointes.\n\n➡️ Le bannissement : lorsque vous avez reçu 4 avertissements, ou que votre comportement a été trop néfaste, nous vous excluons du serveur avec une interdiction de revenir pour une durée déterminée ou non.\n\nHors situations exceptionnelles, si vous avez plusieurs mutes rapprochés ou que commettez une faute grave, vous serez sanctionné par un avertissement.\n\nSachez que l''équipe de modération se réserve le droit de sanctionner un comportement qui ne respecterait pas la bienséance et le savoir-vivre, même si celui-ci ne va pas à l''encontre de l''une des parties de ce présent règlement.\n\nIl est inutile de contester en privé une sanction à l''un des administrateurs ou l''un des modérateurs.'),
('0', 'ban_scam', '**Vous êtes à présent banni du serveur**\nVotre compte semble avoir été compromis. Pour votre sécurité, nous vous conseillons de changer vos mots de passe.\nSi vous estimez que cette sanction est illégitime, vous pouvez effectuer une demande de levée de bannissement que nous étudierons à l''adresse https://moderation.ctrl-f.info');

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
