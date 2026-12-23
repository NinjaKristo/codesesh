# Pi Roam integration notes and compatibility boundaries

The `pi-roam` adapter is implemented in `crates/codesesh-core/src/agents/pi_roam.rs` and `crates/codesesh-core/src/agents/pi_roam/transcript.rs`.

## Storage layout and path resolution

Based on upstream `earendil-works/pi` (its env path module, roam files and sessions table structure, and durable conversation storage):

- Default root containing each `<name>` instance (`^[a-z0-9][a-z0-9_-]{0,31}$`):
  - macOS: `~/Library/Application Support/Pi/pis` (`XDG_*` is not read)
  - Linux / POSIX: `${XDG_DATA_HOME:-~/.local/share}/pi/pis` (only an absolute `XDG_DATA_HOME` applies)
  - Windows: `%LOCALAPPDATA%\Pi\pis` (default `%USERPROFILE%\AppData\Local\Pi\pis`)
- `PI_ROAM_DATA_DIR` accepts either a single `--dir` instance directory or a `pis/` directory with several instances. When unset, the development fallback `data/pi-roam` is kept.
- Each instance has two levels of WAL-mode SQLite:
  - `<instance>/server/store.sqlite`: session index, workspace titles, project hierarchy, directories, main conversation IDs and subagent names (tables `pi.sessions.store:pi.sessions.agents`, `pi.sessions.store:pi.sessions.conversations`, `pi.sessions.store:pi.sessions.settings`, `pi.things.store:pi.things.workspaces`).
  - `<instance>/workers/<session_id>/store.sqlite`: the durable conversation record of each session (tables `pi.harness.durable:conversations`, `pi.harness.durable:entries`).
- Always open read-only (`SQLITE_OPEN_READ_ONLY` + `busy_timeout` + read-only transactions). The derived FTS index `server/search.sqlite` is not read. Watching and listing skip unrelated directories such as `plugin-sources/`.

## Parsing and session tree conventions

- **Main session and branch ancestors**: the main `session_id` is the worker directory name. Read the `Agents.main` conversation and follow the `parent.conversationId` / `parent.at` chain to add ancestor messages from before the branch.
- **Subagents as separate child conversations**: a subagent conversation in the same worker database (`subagent = 1`, or `owner_conversation_id != 0` / with a `parent`) is output as its own child session with `session_id` `<session_id>.<conversation_id>`, attached to the main session through `parent_reference` (nested subagents attach to their non-empty parent subagent).
- **Forked subagent deduplication**: a forked subagent reads only entries of its own `conversation_id`, so main conversation prefix messages and token/cost totals are not counted twice.
- **Linking parent and child messages**: direct `pi__subagents__tools__{spawn,send,answer,update,stop}` calls and calls expanded from `codemode` resolve the target subagent; an assistant turn with a single target backfills `message.subagent_id`. A subagent's report to the main conversation through `pi.harness.input` (`author.kind == "subagent"`) keeps `subagent_id` and `nickname` and is marked `automated = true`.
- **Body cleanup and usage**: `pi.harness.input` drops `<sender/>`, the optional chat digest and trailing mention text expansions (keeping image blocks from mentions). `pi.html-widgets.send` becomes a structured `widget · send` tool card (without the `<widget-send>` XML shell). `pi__html_widgets__widget__*` and `pi__things__workspace__open` are backfilled from `server/store.sqlite` with the widget name, version and untruncated HTML (up to 256 KiB per version) and shown in the Web UI as structured HTML/state changes. When `pi.tool-result` has `data.diagnostics`, trailing render diagnostic text blocks are dropped, `interrupted`/`aborted`/`abandoned` states are mapped, and `details.calls` of `codemode` is expanded. `pi.compaction` drops its `<summary>` wrapper. Empty sessions without messages and `pi.system` are skipped. Archived sessions are kept by default. Tokens and cost follow the `pi` breakdown (`usage.output` already includes `usage.reasoning`; nonzero recorded cost wins, and zero or missing values are estimated from model prices).
- **Deletion and retention**: failure to open or read an existing `server/store.sqlite` or worker database reports an error and keeps the cache. If the whole instance or `workers/` directory disappears, the cache is kept. Deletion is confirmed only when `workers/` exists and a single session directory was removed. Native resume commands are not supported yet.
