# CodeSesh scanning, caching and price refresh

## Scan pipeline and concurrency boundaries

- On startup, Web mode restores an immutable snapshot from SQLite to serve queries and reconciles source data in the background. `--json` mode completes one scan, writes the cache, prints and exits.
- Scans of one Agent run serially under a mutex; different Agents share bounded concurrency. A running service writes its cache through the single SQLite writer, committing sessions, messages, derived facts, FTS and checkpoints in a transaction, then publishes the in-memory snapshot and SSE after success.
- `parser_version(agent)` in `crates/codesesh-core/src/agents.rs` is the cache invalidation key. Any change in the meaning of an adapter's parsed output must raise its `parser_version`; otherwise a warm cache of unmodified source files is not parsed again.
- When a source stores tool calls and results as separate records, use `crates/codesesh-core/src/agents/tool_calls.rs` to pair them and settle interrupted calls. Adapters do not write their own pairing rules.

## Incremental reads, watching and cancellation

- File events are only refresh hints and never change sessions directly. Changes to companion indexes, parent/child sessions and shared metadata widen the affected scope. If the scope cannot be narrowed safely, rescan the source.
- For database sources, a changed database mtime does not mean a row was deleted. Changes are identified incrementally by session key and content fingerprint. The main database, WAL and journal are watched; `-shm` is ignored.
- `notify` watches existing data roots (or the nearest existing ancestor when a root does not exist yet). Watches are rebuilt after a directory is created, replaced, moved or deleted, and duplicate paths are merged. Ordinary file events schedule the next refresh and do not interrupt a batch being committed.
- An explicit refresh or exit invalidates older scans. The writer checks for cancellation before committing. A rejected batch must discard uncommitted incremental state, restore the persisted baseline and not advance the checkpoint.

## Backfill, checkpoints and source removal

- The first reconciliation processes the source list within the startup time window first, then backfills full history in batches. A checkpoint records the list signature, offset, epoch and pricing generation. The offset is restored only when the list, parser version and generations all match, and it is committed in the same transaction as the batch.
- An incomplete batch must advance the checkpoint (the runtime rejects loops without progress). The list time window is not a cache TTL and does not invalidate history outside it.
- **Vanished source vs. confirmed deletion**: after a user removes an Agent or its source directory, keep the collected cache and treat the missing source as neither a failure nor a deletion. An item enters `removed` only when the source directory is available and the scan clearly confirms that single source no longer exists. Read or parse failures always keep the existing cache and report an error.
- On startup, persisted source fingerprints (data root, parser version, pricing generation, content fingerprint) are verified; matches are reused without spending the batch budget. A Pi file fingerprint also includes `parentSession` and the parent header relation, so a changed parent causes children to be parsed again while appended parent text does not affect the child fingerprint.
- **Codex compression and archives**: scan `rollout-*.jsonl` and stream-decoded `rollout-*.jsonl.zst` under both `sessions/` and `archived_sessions/`. The uncompressed JSONL path is the logical source key. Plain text wins when both exist, moving between directories keeps the session reference, and a damaged compressed stream fails the scan instead of publishing half a replacement.

## Price cache and historical repricing

- The standalone service and the Hub use only local prices: a saved price cache if one exists, otherwise the bundled prices. Nothing is downloaded. A Worker uploads only pricing inputs.
- `Pricing` (`crates/codesesh-core/src/pricing.rs`) combines the official catalog with `model_price_overrides` from the user state database; overrides win. When known usage is positive, a zero cost at the effective price is still recorded as `CostSource::Estimated`; missing usage stays unknown. A manual cache write price applies to every cache duration. `remap` can map only to a model that already has an official price.
- A scan batch uses a fixed price snapshot. Before publishing, the writer holds the pricing read lock and recalculates with `PricingSnapshot::with_latest`. A change in official prices or effective overrides creates a new generation, and `Runtime::reprice_all` recalculates from cached pricing inputs in batches of at most 32 sessions (without parsing bodies again or rebuilding FTS), interleaving with Worker uploads/standalone scans. Existing recorded cost takes precedence over estimates.
- Statistics on unmatched models come from `crates/codesesh-core/src/analytics/unmatched.rs` per window and do not block reading override rules. `session_usage_bucket` is used only when message usage matches the head and every message shows the same model; otherwise head pricing inputs in `meta_json` are read by session activity time to avoid counting twice.
- Details read committed SQLite messages. When messages are appended, a view at the bottom follows new content; while reading history, the anchor and measured heights stay in place.
