# CodeSesh SQLite storage and migration

Session lists, structured details, search indexes and scan progress are stored in `~/.codesesh/codesesh.db` (Windows: `%USERPROFILE%\.codesesh\codesesh.db`), using the SQLite built into the binary with WAL and foreign key checks.

<!-- repo-fact:cache-schema-version:start -->
- Current schema: `CACHE_SCHEMA_VERSION = 42`
<!-- repo-fact:cache-schema-version:end -->

`crates/codesesh-core/src/storage/schema.sql` and `crates/codesesh-core/src/storage/schema.rs` are the authority on tables, indexes and each migration. For the mixed zstd BLOB/text encoding of bodies, see `crates/codesesh-core/src/storage/body.rs`; for reading details, see `crates/codesesh-core/src/storage/read.rs`.

## Persistence contract and search invariants

- The session primary key is `(source_node_id, agent_name, session_id)` (`local` for this machine). Messages and file activity are cleaned up through composite foreign key cascades. The serde form of persisted types stays compatible; a schema change must add a migration in `schema.rs` and raise `CACHE_SCHEMA_VERSION`.
- `message_fts` and `session_title_fts` are contentless FTS5 virtual tables kept in sync by the writer, with per-character splitting of Han text and a `code_tokens` column for identifier parts. Search recalls candidates with FTS; queries with Han characters, punctuation or several parts then verify the text in result order and stop once enough are found. A plain word matches whole words only (`_`, `-` and punctuation separate words); `*` expands through the FTS vocabulary tables (`message_vocab`, `session_title_vocab`).
- `message_tools` stores `calls` and `errors` per message and tool. The Dashboard sums them per agent.
- Checks of a detail's message count must use the materialized `session_documents.indexed_message_count`, not the source statistic `stats.message_count` (some Agents merge several source records). Times keep fractional millisecond precision, and floating-point formatting differences do not count as content changes.
- The 15-minute usage buckets (`session_usage_bucket`) align with current time zone offsets (all multiples of 15 minutes), so attribution by bucket for Web calendar-day windows matches per-message attribution. Unaligned bounds passed directly to the API err by at most one bucket.
- A running service commits sessions, messages, derived facts, FTS and checkpoints in a single SQLite writer transaction, then publishes an immutable in-memory snapshot and SSE. HTTP queries use separate read-only connections and read transactions.

## Schema upgrades, recovery and compaction

- Opening a database first reads `PRAGMA user_version` (with support for `cache_meta.version` in old databases). A new database is created at the current schema. A future version is refused so an old implementation cannot overwrite an unknown format. A failed migration transaction rolls back.
- Large irreversible migrations (such as from schema 35 or earlier, after which an old version cannot open the database) first create a timestamped backup with `VACUUM INTO`. The incremental path (schema 36–41 → 42) adds columns/tables in place and performs body compression, bucket backfill and FTS rebuilds in resumable batches.
- Missing or outdated FTS virtual tables are recovered by creating the tables and rebuilding in resumable batches.
- When opening a file database whose free pages are at least 1/4 and more than 64 MB, one `VACUUM` runs automatically. Failures such as low disk space are only reported and do not block startup.

## User state database (`state.db`)

- Bookmarks, custom aliases and `model_price_overrides` are stored in the separate `~/.codesesh/state.db` (currently schema 5, managed by `crates/codesesh-core/src/state/`, overridable with `CODESESH_STATE_DIR`).
- `--clear-cache` clears only the session cache, not user state. Before an old state database is upgraded, a timestamped backup is made if its user tables are not empty. Model price overrides stay local to the instance running the Web service and are not synced by the Hub/Worker protocol.

## Data directory migration

- Everything is stored in `~/.codesesh/` by default. `CODESESH_STATE_DIR` / `CODESESH_LOG_DIR` override their directories. `CODESESH_STATE_STORE=memory` does not migrate state on disk. XDG / APPDATA variables are used only to locate old default paths.
- When old data needs migrating, the CLI lists the paths and asks for confirmation that the old version has exited (the default is to cancel). A non-interactive terminal does not block; exit the old version, then pass `--migrate-data` explicitly. `--help`/`--version` neither create directories nor migrate. `--json` writes prompts only to stderr.
- SQLite databases are copied with the Backup API to keep WAL data, and integrity, schema and table contents are verified (ordinary files are compared by SHA-256). Verified old files and empty directories are deleted only after the new data is published and `migration-v1.json` is written. If a source changes or cleanup fails, the exact paths are listed and the verified new data remains usable.
- Idempotency: a failed cleanup does not repeat the migration; if a new target is later deleted, the old copy is not imported again; if the record is missing but the target exists, the target is always kept and the record is written, with no automatic merge or overwrite. `--clear-cache` skips importing the old database, `--no-cache` uses a temporary database, and `--json` does not migrate the user state database.
