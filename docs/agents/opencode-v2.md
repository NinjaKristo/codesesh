# OpenCode V2 compatibility evidence and boundaries

- **Scope and baseline**: V2 is supported under the existing `opencode` identity (`zcode` stays on V1 without V2). The upstream baseline is `anomalyco/opencode` `2.0.15` (commit `88a9688`: `session/sql.ts`, `schema/session-message.ts`, `database/v1-migration.bun.ts`, `cli/database-path.ts`). Tests use synthetic SQLite samples built to the protocol.
- **Read-only**: reads SQLite on disk only in read-only transactions; does not start OpenCode or trigger upstream migrations.

## Path discovery

One instance reads one database (so copies from different channels cannot cause session ID conflicts):
1. An explicit `sourceRoot` reads `<sourceRoot>/opencode.db` (environment variables do not override it).
2. Otherwise `OPENCODE_DB` is used (relative paths resolve against the OpenCode data directory; an explicit path that does not exist has no fallback; `:memory:` is not readable history).
3. The default data directory follows `XDG_DATA_HOME/opencode` (when unset, `~/.local/share/opencode`, including on Windows). Only when the standard database is missing does it fall back to `data/opencode/opencode.db`. Custom channel files `opencode-*.db` are not enumerated or merged. Watching also polls the main database/WAL/journal and excludes `-shm`.

## Choosing V1 or V2, and preventing resurrection during migration

Decide by **table structure**, not by the session `version` string (migration keeps old version strings). Run all related queries in one read-only transaction to prevent torn reads across states:

| Database tables and `kv` state | Behavior |
| --- | --- |
| Neither `session_v2` nor `session_message` | Use V1 |
| Only the old development `session_message`, no `session_v2` | Unsupported schema: the scan fails and the cache is kept |
| `session_v2` exists, and the V1 tables are empty or `kv['migration.v1-v2.phase'] == 'completed'` | Read only V2 (**never fall back to V1**, so deleted sessions cannot return and stale data is not shown) |
| `session_v2` exists and migration is unfinished | Read V2, plus V1 sessions **before the cursor and not in `session_v2`** |

Upstream migration copies sessions one transaction at a time in **descending** session ID order and records the last copied ID as the `kv` cursor. So `id < cursor` and not in `session_v2` means not yet copied (read from V1; no cursor means nothing was copied). `id >= cursor` but not in `session_v2` was deleted in V2 and must never be revived from V1.

## Mapping, usage and sync invariants

- `directory` is the Location root and `path` is a subpath; do not treat `path` as the working directory. `parent_id` maps to `parent_reference`. **`fork_session_id` does not map to a parent-child relation** (forks appear separately and are not counted twice). Cyclic parent chains must not loop forever.
- `idle` is an internal execution boundary and is not shown. `synthetic`/`system`/`skill` are marked as automated messages and are not used as title fallbacks. `tool.state.streaming` → `running`. `question` reads `metadata.answers` by original question index and leaves missing answers empty without guessing. Unknown types keep their label and raw serializable content. Damaged outer message JSON or schema must fail the scan and keep the cache.
- **Usage and cost**: `session_v2.tokens_*` is the only session usage source (upstream `input` excludes cache, so add back `cache_read` and `cache_write` to match V1; `output` includes reasoning). When message cost is missing or 0, estimate with that message's own model. **A forked session copies old messages but its usage starts at 0, so use only `session_v2.cost` and never add estimates for copied history to the new session's cost.** Provide `model_usage` only when message usage adds up to the session total and every message has an explicit model.
- **Empty baseline protection**: force one refresh the first time an empty baseline has no session version information. After a successful commit, skip unchanged scans by database fingerprint. `sourceFingerprint` covers source fields, message content ordered by `seq`, and `parser_version`.
