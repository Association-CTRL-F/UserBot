-- ============================================================================
-- USERBOT - ARBITRAGES DE DONNEES AVANT LA MIGRATION V6
-- Compatible MariaDB 10.4+
--
-- migrate.sql refuse de trancher quand plusieurs commandes personnalisees
-- revendiquent le meme declencheur (nom ou alias) : il s'arrete et liste les
-- conflits. Ce fichier contient les decisions prises pour les conflits connus
-- de la base de production. A executer dans la base UserBot, juste AVANT
-- migrate.sql, apres une sauvegarde :
--
--   mariadb -u USER -p BASE_USERBOT < config/BDD/arbitrages_v6.sql
--
-- Rejouable : chaque arbitrage verifie l'etat de la base et ne fait rien si le
-- conflit n'existe plus (ou si la base est deja en v6).
--
-- Decision du 2026-12-14 - declencheur `chaise` :
--   - `chaise` (commande d'origine, 2020) et l'alias `chaise` de `siege`
--     renvoient au meme sujet (achat d'un siege de bureau) ;
--   - `siege` est la version complete et a jour (2 articles + 1 video, modifiee
--     en 2024) ; le bouton de `chaise` a une URL invalide (deux liens et du texte
--     colles), que Discord refuserait ;
--   - donc : `!chaise` affiche `siege`. La commande `chaise` est supprimee et ses
--     utilisations (use_count) sont ajoutees a `siege`.
-- ============================================================================

SET NAMES utf8mb4;

DELIMITER $$

DROP PROCEDURE IF EXISTS ub_arbitrage_chaise$$
CREATE PROCEDURE ub_arbitrage_chaise()
BEGIN
    DECLARE v_chaise_id BIGINT UNSIGNED DEFAULT NULL;
    DECLARE v_siege_id BIGINT UNSIGNED DEFAULT NULL;
    -- Aucun conflit trouve : les variables restent NULL, sans erreur.
    DECLARE CONTINUE HANDLER FOR NOT FOUND BEGIN END;

    IF LOWER(DATABASE()) IN ('moderation', 'urls_api') THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Base interdite : ce script doit uniquement etre execute dans la base UserBot.';
    END IF;

    -- Uniquement avant la migration v6 (les alias sont encore dans custom_commands.aliases).
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'custom_commands' AND column_name = 'aliases'
    ) THEN
        SELECT s.id, c.id INTO v_siege_id, v_chaise_id
        FROM custom_commands s
        JOIN custom_commands c ON c.guild_id = s.guild_id AND LOWER(TRIM(c.command_name)) = 'chaise'
        WHERE LOWER(TRIM(s.command_name)) = 'siege'
          AND FIND_IN_SET('chaise', LOWER(REPLACE(COALESCE(s.aliases, ''), ' ', ''))) > 0
        LIMIT 1;

        IF v_siege_id IS NOT NULL AND v_chaise_id IS NOT NULL THEN
            START TRANSACTION;
            UPDATE custom_commands s
            JOIN custom_commands c ON c.id = v_chaise_id
            SET s.use_count = s.use_count + c.use_count
            WHERE s.id = v_siege_id;
            DELETE FROM custom_commands WHERE id = v_chaise_id;
            COMMIT;
            SELECT 'chaise' AS declencheur, 'siege' AS attribue_a,
                   'commande chaise supprimee, utilisations reportees sur siege' AS action;
        ELSE
            SELECT 'chaise' AS declencheur, 'aucune action' AS action,
                   'conflit absent (deja arbitre ou donnees differentes)' AS detail;
        END IF;
    ELSE
        SELECT 'chaise' AS declencheur, 'aucune action' AS action,
               'base deja migree en v6 : utiliser /commands-admin' AS detail;
    END IF;
END$$

CALL ub_arbitrage_chaise()$$
DROP PROCEDURE ub_arbitrage_chaise$$

DELIMITER ;
