# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

UserBot is a single-guild Discord bot (discord.js v14, Node ≥ 26) for the "Entraide Informatique" server (association CTRL-F, repo `Association-CTRL-F/UserBot`). It is written in TypeScript **run natively by Node** (type stripping, no build step) against MariaDB 10.4+ through Kysely + `mysql2`. User-facing strings, code comments, log messages and commit/CI labels are in **French**: keep new ones in French.

## Commands

```bash
npm start                  # node --env-file-if-exists=config/env/bot.env --import ./src/instrument.ts src/main.ts
npm run commands:deploy    # push slash commands to Discord (guild-scoped if DISCORD_DEV_GUILD_ID, else global)
npm test                   # typecheck + lint + unit tests + prettier check (CI's quality job)
npm run typecheck | lint | test:unit | format | format:check | audit
node --test src/path/file.spec.ts                              # single test file
node --test --test-name-pattern="<regex>" src/path/file.spec.ts
npm run docker:build       # build and start via docker/docker-compose-build.yml
```

The bot publishes its slash commands on `clientReady` (`src/app/commands/sync_application_commands.ts`), only when they differ from what Discord has (`needsCommandSync`, normalized with Zod; guild commands come back with `contexts: null`). Global, or guild-scoped when `DISCORD_DEV_GUILD_ID` is set. `npm run commands:deploy` does the same without starting the bot.

DB-backed specs are skipped unless `USERBOT_TEST_DATABASE_URL` (empty DB, `config/BDD/userbot.sql` imported) and `USERBOT_TEST_MODERATION_DATABASE_URL` (fixture `config/BDD/test/moderation_test.sql`) are set (`mysql://user@host:port/db`). Use a **throwaway MariaDB 10.4**: XAMPP's binaries (`C:\xampp\mysql\bin`, `mysql_install_db.exe` / `mysqld.exe` / `mysqladmin.exe`) with a scratch datadir under the scratchpad and a non-3306 port, never XAMPP's own data or a real DB. Stop the instance you started when done. CI runs the same in its `database` job.

## Configuration

Both sources are validated with Zod at startup; the bot refuses to boot if invalid.

- **Env** ([src/core/config/env_schema.ts](src/core/config/env_schema.ts), `config/env/bot.env`, see `bot.example.env`): required `DISCORD_TOKEN`, `DB_HOST`, `DB_USER`, `DB_PASS` (may be empty, must exist), `DB_NAME_USERBOT`, `DB_NAME_MODERATION`, `DB_NAME_URLS_API` (three **distinct** names). Defaults: `DB_PORT` 3306, `DB_POOL_SIZE` 10, `CONFIG_PATH` `./config/env/config.json`, `HEALTH_PORT` 3000, `HEALTH_ERROR_THRESHOLD` 5, `HEALTH_ERROR_WINDOW_MINUTES` 15, `SCHEDULER_INTERVAL_MS` 10000, `LOG_LEVEL` info, `LOG_PRETTY` false, `AUDIT_RETENTION_DAYS` 180, `TASK_HISTORY_RETENTION_DAYS` 90. Optional `DISCORD_DEV_GUILD_ID` scopes commands to a dev guild (bot and deploy script); `DISCORD_APPLICATION_ID` is read only by `scripts/deploy_commands.ts`. There is no `TIMEZONE` env: the timezone is in config.json.
- **Guild config** ([guild_config_schema.ts](src/core/config/guild_config_schema.ts), `config/env/config.json`): `timezone`, `richPresenceText`, `guild.{GUILD_ID, TIMEOUT_JOIN, COMMANDS_PREFIX, channels, roles, managers}`. Everything but `GUILD_ID` has a default. `config.json` is owned by the infra (Ansible role `roles/docker/userbot` of the private repo `Association-CTRL-F/infra-backup`, variable `userbot_config`) and **never written** by the bot. Emanon's model: the first `/setup` stores the **whole** config in the `guild_config` table (one row per guild); while that row exists it is used instead of the file (INFO log « Utilisation de la configuration en base », with the keys that differ from the file), until `/setup reset` deletes it. `ConfigStore.update(change, actorId)` validates the candidate **before** saving, skips no-op changes, then swaps the in-memory value; `GUILD_ID` only comes from the file. An invalid stored config stops the boot with a message naming the table. A new key must be added to the schema. `banEmotesAtJoin.json` lives next to config.json and is read through Zod too.

## Architecture

### Boot ([src/main.ts](src/main.ts))
`loadEnv` → `createDatabases` (3 Kysely pools, `SET time_zone='+00:00'` per connection) → `assertSchemaVersion` (`MIN_SCHEMA_VERSION` = 7 in `core/database/min_schema_version.ts`) → `ConfigStore.load` (config.json + DB overrides) → `createClient` → `buildHandlerIndex(registry)` → builds `AppContext` → every event handler registers on the client → health server (`/health/live`, `/health/ready`: Discord up, DBs pingable, scheduler running, not shutting down; `/health/errors`: 503 once `HEALTH_ERROR_THRESHOLD` error/fatal lines were logged in the sliding window, counted by `withErrorCounting` around the logger) → login. Docker's healthcheck uses `/health/ready`; Uptime Kuma (prod, `monitoring` network) probes `/health/ready` and `/health/errors` and notifies Discord. The `clientReady` event starts the `DurableScheduler`. Boot errors log a French fatal line and exit 1. `shutdown` (SIGINT/SIGTERM) stops the scheduler, the client, the pools.

`AppContext` ([src/app/app_context.ts](src/app/app_context.ts)) is the service locator passed to every handler: `client, env, config (ConfigStore), db {userbot, moderation, urlsApi}, logger, runtime, scheduler, audit, caches, handlers, version`. Repositories are built on the fly from `context.db.*`.

### Registry and router
- No folder scanning and no `export default`: [src/app/registry.ts](src/app/registry.ts) imports every command, component and event explicitly. Duplicates throw in `buildHandlerIndex`.
- Commands: `defineSlashCommand`, `defineUserContextMenu`, `defineMessageContextMenu` (`src/app/interactions/`). They force `setContexts(Guild)` and `setDefaultMemberPermissions(permission)`.
- Components: `defineButton` / `defineModal` / `defineStringSelect` with `prefix` and `permission`; the router resolves a component by its prefix only. customId format `prefix:arg1:arg2` built by `buildCustomId` (parts non-empty, no `:`, ≤ 100 chars) and parsed by `parseCustomId`.
- Events (`defineEvent({ event, once?, execute(context, ...args) })`): several handlers may listen to the same discord.js event; failures are caught and logged per handler.
- Router ([interaction_router.ts](src/app/interactions/interaction_router.ts)): refuses during shutdown and outside the configured guild, resolves the target, checks `permission` itself only where Discord does not (`is_gated_by_discord.ts`: buttons/selects on public messages; commands, autocomplete, modals and ephemeral components are left to Discord, whose Integrations overrides may open a command to a role lacking the permission), runs it, audits privileged targets (`permission !== null`, autocomplete excluded). `UserError` subclasses show their message to the user; any other error is logged with a correlation id and the user gets « réf. `<id>` ». `replyEphemeral` replies, or follows up after a defer; for a deferred **command** it first deletes the pending reply, never for components. Modals that do not defer must reply directly.
- Permissions live on each definition (`permission: bigint | null`), not in a separate table. A new admin/moderation command needs a non-null `PermissionFlagsBits.*`. Use `features/moderation/ensure_target_hierarchy.ts` before acting on another member.

### Messages and reactions
`messageCreate` runs the ordered `messageSteps` ([features/messages/message_steps.ts](src/features/messages/message_steps.ts)): spam → username → joinRole → notext → autoThread → customCommand → alerts → mentionGreeting → quotes. A step returns `'continue'` or `'stop'` (message consumed: deleted, command run); a throwing step is logged and the next one still runs. `messageReactionAdd` iterates `reactionHandlers` (`matches` + `run`): report 🚨, join-ban, auto-thread 💬. Bot messages, other guilds and webhooks are ignored upstream.

Delete messages on behalf of the bot with `deleteMessageAsBot(message, context.caches)`: it records the id in `caches.botDeletedMessageIds` so the deletion log does not attribute it to a moderator.

### Telemetry
OpenTelemetry is opt-in: `src/instrument.ts` (loaded with `--import`, before anything imports mysql2) starts the NodeSDK only when `OTEL_EXPORTER_OTLP_ENDPOINT` is set; the SDK reads every other `OTEL_*` variable itself. ESM needs `import-in-the-middle`'s sync hooks (`register({ include: ['mysql2'] })`). Instrumented: mysql2 (DB spans), undici (Discord REST, interaction/webhook tokens masked by `redact_discord_url.ts`). Manual spans: one per Discord event handler (`define_event.ts`, kind CONSUMER, with the Discord ids of its arguments from `discord_span_attributes.ts`; renamed `command <name> <subcommand>` etc. by the router, with `userbot.correlation_id`), one per message step (`message.step <name>` + outcome), one per matching reaction handler, one per scheduler tick with a child per job and a grandchild per processed item (`scheduled_task <type>`, `reminder.deliver`, `mute.expire`, `giveaway.draw`, `join_ban.expire`; failures marked with `recordSpanError`). Discord REST spans are named by route (`POST /channels/:id/messages`, `discord_request_name.ts`). The logger also emits every line as an OTel log record (trace-correlated). Wrap new entry points with `withSpan` (`core/telemetry/with_span.ts`); `shutdownTelemetry` flushes on exit. Prod: Maple at `http://maple:4318` (HTTP/protobuf), token in the server-side env only.

### Scheduler
`DurableScheduler` runs `ScheduledJob`s (`name`, `everyMs`, `run(context)`) every `SCHEDULER_INTERVAL_MS`, never overlapping. Jobs are listed in `main.ts`. Reminders, mutes, giveaways, join-ban prompts and the retention purges are DB-driven claim → process → mark/fail jobs with attempt counts and backoff. Generic deferred work uses `scheduled_tasks` (slowmode end, join-role removal): typed handlers via `defineScheduledTaskHandler` (Zod payload), registered in `features/scheduled_tasks/scheduled_task_handlers.ts`; `ScheduledTaskRepository.scheduleIfAbsent` for catch-up. Never use `setTimeout` for business deadlines.

### Data layer
- Table types are hand-written Kysely types in `src/core/database/tables/*_table.ts`; repositories (`*_repository.ts`) sit in their feature folder and hold the queries. Use transactions for multi-statement work.
- mysql2 type facts (pool options `supportBigNumbers`, `bigNumberStrings`, `decimalNumbers`): BIGINT and `COUNT(*)` → `string`; DECIMAL, `SUM`, TINYINT → `number`; DATETIME → `Date` (UTC); JSON/longtext → `string` (validate with Zod; `jsonStrings: true` is required: MariaDB ≥ 10.5 flags JSON columns and mysql2 would otherwise return objects); `insertId` and `numUpdatedRows` → `bigint`.
- Three DBs. Only `userbot` is managed here (schema **v7**). `moderation` (`bans_logs`, `warnings_logs`, `demandes_logs`) and `urls_api` (`keys`) are external and shared; their types are inferred and should be checked against the real schemas.
- Schema baseline is **v7**: `config/BDD/userbot.sql` (fresh install, one `schema_migrations` row `(7, 'schema_initial')`) and `config/BDD/migrate.sql` (refuses a DB below v7 or without `schema_migrations` (`@UB_BASELINE_VERSION`), then applies newer versions; replayable). A schema change updates **both**: a new replayable `SCHEMA VN` section at the end of `migrate.sql` ending with `INSERT IGNORE INTO schema_migrations`, the same schema and version row in `userbot.sql`, and `MIN_SCHEMA_VERSION` (`schema_files.spec.ts` checks they agree). Before running it on prod: dump the `userbot` DB and rehearse on a copy (a MariaDB 13 dump starts with a `/*M!999999\- enable the sandbox mode */` line that a 10.4 client rejects: drop it).
- **Never resolve data ambiguity silently** (user requirement). If migrating data could pick one owner among several (e.g. a trigger claimed by two custom commands), the migration must stop before writing, list the conflicts and let an admin fix the data (the DB itself enforces unique triggers through `custom_command_triggers`). Only lossless dedupes (same command, same value) may be dropped quietly. The same rule applies in code: conflicts raise a `UserError` naming the culprit, never a "first wins".
- MariaDB 10.4 constraints: no `SKIP LOCKED`, no newer-only syntax or collations (`uca1400`); claim rows with conditional `UPDATE ... WHERE status = ...`. Verify schema changes on a throwaway 10.4: fresh import, upgrade of a copy of the previous version, replay, schema equality.
- Message templates: table `message_templates`, keys in `features/templates/template_keys.ts`, defaults inserted with `guild_id = '0'` (the guild row wins).

## Conventions
- Native TS: `erasableSyntaxOnly` (no enum, namespace, parameter properties), `verbatimModuleSyntax` (`import type`), imports with `.ts` extensions, `strict`, `noUncheckedIndexedAccess`.
- No `any`, no `!`, no workaround `as`. `type` over `interface`. `Readonly<>` parameters.
- File names in `snake_case`; **one runtime export per file**, named exports only, no barrels, ~150 lines max per file (hence many small files). Group by domain in `src/features/<domain>/`; promote to `src/shared/` on the second use.
- Zod at every boundary (env, config.json, JSON files, HTTP responses, JSON columns). Errors are typed classes (one per file); user-visible ones extend `UserError`.
- Pure logic (no discord.js import) is separated and covered by a `*.spec.ts` next to it (`node --test`, factories for data). Discord-facing code is not unit-tested.
- Prettier: tabs (width 4), no semicolons, single quotes, width 100. ESLint (typescript-eslint) enforces `curly`, `prefer-template`, `no-shadow`, `eqeqeq`.
- Use `core/download/download_buffer.ts` (size- and time-limited) for external files, never a bare `fetch` on user URLs.

## Deployment
CI (`.github/workflows/CI.yml`, Node 26): `quality` (`npm test` + `npm audit --audit-level=high`), `container` (Docker build, no push), `codeql`, `database` (all tests against MariaDB 10.4 and `latest` (close to prod, MariaDB 13): fresh `userbot.sql`, `migrate.sql` replayed twice then refused on an empty DB, moderation fixture). CD (`CD.yml`) runs on a `v*.*.*` tag: builds and pushes `registry.ctrl-f.info/ctrlfdocker/userbot` (`<version>` and `latest`), creates the GitHub release, then over SSH pulls `latest`, runs `docker compose -f docker/compose.yml up -d userbot` (server-side file, not in the repo) and waits for the container to become healthy. The runtime image is distroless Node 26 (no shell, node at `/nodejs/bin/node`, `USER 1000:1000`) with only `src/`, `package.json` and `config/commands`. In prod (infra-backup layout): compose `/home/ctrlf/docker/compose.yml`, env `/home/ctrlf/docker/userbot/env`, container `userbot`, and `config.json` is bind-mounted alone from `/containers/userbot/config/env/config.json` (deployed by Ansible; the bot only reads it). Before deploying a release that raises `MIN_SCHEMA_VERSION`, run `migrate.sql` on the prod DB. `banEmotesAtJoin.json` is read next to it inside the container. Prod DB access: SSH tunnel to the `mariadb` container on `ctrl-f.info` (user `ctrlf`).
