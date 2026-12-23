# MiniMax Code compatibility evidence and boundaries

- **Agent identity**: `minimax-code` (display name `MiniMax Code`, resume command `mcode --session <sessionId>`).
- **Upstream baseline**: CLI `@minimax-ai/code@0.4.12`, commit [`81b666a10bb1bd097633b373679dbf399278b8d3`](https://github.com/MiniMax-AI/minimax-code/commit/81b666a10bb1bd097633b373679dbf399278b8d3). Package paths and table structure were checked statically; tests use synthetic SQLite samples built to the protocol. This does not certify Desktop or every historical version.
- **Scope**: reads only SQLite already on disk. It does not read the old ledger, trigger upstream migrations, stitch in the `messages.jsonl` model context or display copies (so compacted context cannot overwrite full history or duplicate messages), or read local media stripped by upstream.

## Directory priority and watching

One data root is selected by priority (two directories are never merged, to prevent duplicates; an explicit path that does not exist has no fallback):
1. `sourceRoot` set explicitly by the program or a test
2. `MINIMAX_DATA_DIR`
3. `MAVIS_DATA_DIR`
4. Default candidates `~/.minimax` → `~/.minimax-code` (the first directory containing `v2/sqlite/runtime-state.sqlite`)

- Read a snapshot in a read-only transaction, then close the connection.
- **Measured on macOS WAL**: directory events do not reliably report writes to a WAL that stays open, so watching also polls the main database, WAL and journal (excluding `-shm`, so read-only side effects do not trigger a self-refresh).

## Upstream table pitfalls and semantics

- **`local_runtime_sessions` (columnar v3 first)**: read the columnar columns and **do not rely on `record_json`** (it may be a compatibility placeholder from an old runtime and give a wrong title, archive or hidden state). `agent_name` is an internal subagent name, not the CodeSesh Agent identity. `effectiveModel` in `extra_data_json` is not backfilled into past messages.
- **Filtering and tree structure**: keep archived sessions; hidden root sessions and internal peek/cron/channel sessions do not enter lists; linked subtasks appear with their parent even when `hidden`; the time window selects root sessions first and then brings in descendants, while orphaned child sessions are selected by their own time; sessions without messages are not shown.
- **`local_runtime_message_rows`**: sorted by `(session_id, id)`, with `msg_id` as the stable identity. Tool states `Preparing`/`Prepared`/`Start` → `running`, `Finished` → `completed`, `Failed` (or a result with `isError`/an explicit error) → `error`. Damaged tool argument/result JSON keeps the raw text without losing the session; damaged outer message `data_json` or schema must fail the scan and keep the existing cache. Write `subagent_id` only when a single message uniquely determines `details.sub_session_id` / `details.session_id`.
- **`local_runtime_token_usage` (the only usage source)**: count each row once, without adding displayed message usage or the context window. Keep `cost_usd > 0` as recorded cost; estimate when it is missing or 0. Attach turn usage to the turn's last ordinary assistant message only when there is an explicit `turn_id`, a single model in the turn and an ordinary assistant message. With several models or no link, leave it only in the session total and do not invent message attribution. If the table exists but has no rows, usage is unknown.
- **Content fingerprint**: must cover source row content and `parser_version` (not just `MAX(id)`, `COUNT` or update time) to catch in-place state updates and equal-length edits.
