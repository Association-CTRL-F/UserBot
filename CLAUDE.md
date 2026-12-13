# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Refonte en cours (branche `refonte`)

The bot is being rewritten in TypeScript run natively by Node (no build). The plan and its log live in `~/.claude/plans/userbot-refonte.md`. On this branch, `src/` is the new TS code (explicit registry in `src/app/registry.ts`, router in `src/app/interactions/`, Zod config, Kysely DBs, `*.spec.ts` tests next to sources), and `legacy/` is the old JS bot, kept read-only as the behavioral reference until the final phase. The sections below still describe the legacy layout and will be rewritten in phase 7.

## Project

UserBot is a single-guild Discord bot (discord.js v14, ESM, Node ≥ 24) for the "Entraide Informatique - Capetlevrai" server. It runs against MariaDB/MySQL through `mysql2`. User-facing strings, code comments, log messages and commit/CI labels are written in **French**: keep new ones in French.

## Commands

```bash
npm start                  # run the bot (loads config/env/bot.env unless NODE_ENV=production)
npm run commands:deploy    # push slash commands to Discord (guild-scoped if DISCORD_DEV_GUILD_ID is set, otherwise global)
npm test                   # lint + unit tests + prettier check (this is what CI runs, plus `npm audit --audit-level=high`)
npm run test:unit          # node --test tests/*.test.js
node --test tests/config.test.js                     # single test file
node --test --test-name-pattern="<regex>" tests/     # single test by name
npm run lint               # eslint src scripts tests
npm run format             # prettier --write
npm run docker:build       # build and start via docker/docker-compose-build.yml
```

Starting the bot does **not** register slash commands with Discord. After adding/renaming a command or changing its options, run `npm run commands:deploy`.

Formatting (Prettier): tabs (width 4), no semicolons, single quotes, print width 100. ESLint enforces `curly: all`, `prefer-template`, `object-shorthand`, `no-shadow`, `eqeqeq`.

## Configuration

Two sources, both validated at startup by [src/core/config.js](src/core/config.js); the bot refuses to boot if either is invalid:

- **Environment** (`config/env/bot.env`, see `bot.example.env`). Required: `DISCORD_TOKEN`, `DB_HOST`, `DB_USER`, `DB_PASS` (may be empty but must be defined), `DB_NAME_USERBOT`, `DB_NAME_MODERATION`, `DB_NAME_URLS_API`. The three DB names must be **distinct** ([src/core/database.js](src/core/database.js) throws otherwise). Only the userbot DB is managed by this repo. `moderation` (`bans_logs`, `warnings_logs`, `demandes_logs`) and `urls_api` (`keys`) are external databases shared with other services.
- **Guild config JSON** (`CONFIG_PATH`, default `config/env/config.json`, see `config.example.json`): guild ID, channel/role IDs, comma-separated channel ID lists under `guild.managers`. Validation merges with defaults and checks Discord ID format. `/setup` rewrites this file at runtime via `saveConfig` (atomic tmp-file + rename); new config keys must be added to `defaultConfig` in `config.js` or they won't be validated/persisted.
## Architecture

### Boot sequence ([src/index.js](src/index.js))
1. `prepareClient` ([src/util/clientLoader.js](src/util/clientLoader.js)): loads config, opens three DB pools (`userbot`, `moderation`, `urlsAPI`), **asserts `schema_migrations` version ≥ 2** on the userbot DB, builds the discord.js `Client`, and attaches everything to it (`client.config.db.pools`, `client.config.guild`, `client.cache` TTL caches, registries).
2. Directory-scanning loaders register events, modals, select menus, buttons, then slash commands.
3. Health HTTP server (`HEALTH_PORT`, `/health/live` and `/health/ready`). Ready means Discord connected, DB pingable, all `client.workers` running, and not shutting down. The Docker healthcheck and CD deploy depend on it.
4. `clientReady` event (`once`) starts the `DurableScheduler` and voice-channel/no-speak managers.

The `client` object is the service locator: handlers receive it as their last argument and reach config, pools, caches and workers through it.

### Auto-discovered modules
All handlers are discovered by folder: one subfolder per category, one file per handler, `export default`. No manual registration.

| Folder | Export shape | Keyed by |
|---|---|---|
| `src/slash-commands/<cat>/*.js` | `{ data: SlashCommandBuilder, contextMenu?: ContextMenuCommandBuilder, interaction(interaction, client) }` | `data.name` (duplicates throw) |
| `src/buttons/`, `src/modals/`, `src/select-menus/` `<cat>/*.js` | `{ data: { name }, interaction(i, client) }` | `data.name` |
| `src/events/<cat>/*.js` | default `async (...discordArgs, client)`; optional `export const once = true`, `export const eventName` | file name = discord.js event name |

- Component/modal `customId` routing: exact match first, then the part before the first `:`. Encode state as `name:arg1:arg2`.
- In `src/events/**`, files ending in `Loader.js` are helpers, **not** registered as events (e.g. `voiceChannelsLoader.js` is called from `clientReady.js`).
- Event handler errors are caught and logged by the loader. Interaction errors are caught in [interactionCreate.js](src/events/interactions/interactionCreate.js), which replies with a correlation ID.
- [tests/module-loading.test.js](tests/module-loading.test.js) loads every module with a fake client, so a malformed handler fails `npm test`.

### Permissions ([src/core/permissions.js](src/core/permissions.js))
Permissions are centralized here, not in each command:
- `commandPolicies`: command name → required `PermissionFlagsBits`. Applied both as Discord default member permissions at load time and re-checked server-side on every interaction.
- `componentPolicies`: `customId` prefix → required permission for buttons, modals and select menus.
- Commands/components matching a policy are "privileged" and every execution is written to the audit log (`AuditRepository`).
- Use `ensureTargetHierarchy` for moderation actions that target another member.

A new admin/moderation command or protected component needs an entry here.

### Data layer
- `src/repositories/*Repository.js`: classes wrapping a pool and holding raw SQL (`pool.execute` with `?` placeholders). Use `withTransaction(pool, cb)` from `core/database.js` for multi-statement work. Some commands still query the pools directly.
- [tests/native-schema.test.js](tests/native-schema.test.js) fails if code under `src/` queries legacy table names (`alerts`, `cf`, `commands`, `forms`, `mute`, `vocal`, `votes`). Use the v2 schema tables.
- SQL lives in `config/BDD/`. `userbot.sql` is the fresh-install schema dump (current version: v6). `migrate.sql` is the single canonical, idempotent MariaDB 10.4+ migration that brings any older userbot DB (v1 legacy tables, v5…) to v6 (it never touches `moderation` or `urls_api`). Test SQL changes on a throwaway MariaDB 10.4 (XAMPP's `C:\xampp\mysql\bin` binaries with a scratch datadir on another port, never XAMPP's own data): fresh import, upgrade from v5 and v1, replay, schema equality. `legacy/` holds superseded scripts kept for history only. A schema change must update **both** `userbot.sql` (including its `schema_migrations` row) and `migrate.sql` (new version number).

### Durable scheduler ([src/workers/durableScheduler.js](src/workers/durableScheduler.js))
Reminders, timed mutes and giveaways are persisted in the DB rather than in in-memory timers, so they survive restarts. Every `SCHEDULER_INTERVAL_MS` the scheduler runs claim → process → `markSent`/`markExpired`/`finish`, or `markFailed`/`restoreActive`/`fail` on error. It also runs a daily retention purge (`AUDIT_RETENTION_DAYS`, `TASK_HISTORY_RETENTION_DAYS`). To add a time-based feature, give it a repository with `claimDue`-style methods and a `process*` step here; don't use `setTimeout`.

### Other core pieces
- `core/logger.js`: structured JSON logger (`logger.info({ ...context }, 'message')`, context object first). `LOG_LEVEL`, `LOG_PRETTY`.
- `core/cache.js`: `TtlMap`/`TtlSet` with size caps, used for the `client.cache.*` anti-spam and dedupe state.
- `core/download.js`: size- and time-limited fetch for external attachments. Use it instead of a bare `fetch`.
- `core/shutdown.js`: graceful stop on SIGINT/SIGTERM. Sets `client.runtime.shuttingDown` (interactions are refused), stops workers, closes pools.
- `services/message/messageProcessingService.js`: the message pipeline behind `messageCreate`. It covers cross-channel spam detection (text plus image hashing with `sharp`), which reports to moderators through `spam-action:*` buttons, and DB-backed custom commands triggered by `COMMANDS_PREFIX`.

## Deployment

CI (`.github/workflows/CI.yml`) runs `npm test`, `npm audit`, a Docker build and CodeQL on pushes and PRs. CD runs on a `v*.*.*` tag push: it builds and pushes `registry.ctrl-f.info/ctrlfdocker/userbot` (`<version>` and `latest`) to the private registry, creates the GitHub release, then pulls `latest` on the server over SSH and waits for the container healthcheck (`/health/ready`). The runtime image is distroless Node 26 (no shell, node at `/nodejs/bin/node`, UID 1000) and ships only `src/`, `package.json` and the static assets in `config/`. Env files and `config.json` are mounted at runtime.
