# Documentation map

- [product.md](./product.md): positioning, core jobs, non-goals and trade-off principles
- [architecture.md](./architecture.md): runtime modes, responsibilities and consistency constraints
- [design/scanning-and-caching.md](./design/scanning-and-caching.md): scanning, backfill, checkpoints, repricing and refresh
- [design/sqlite-storage.md](./design/sqlite-storage.md): schema migration, recovery, search indexes and data directory migration
- [design/hub-worker.md](./design/hub-worker.md): data ownership, protocol semantics, recovery and security boundaries for multi-machine collection
- [agents/antigravity-cli.md](./agents/antigravity-cli.md): reverse-engineered format evidence and compatibility boundaries for Antigravity Desktop / CLI / T3 ACP
- [agents/minimax-code.md](./agents/minimax-code.md): upstream table evidence and compatibility boundaries for MiniMax Code
- [agents/opencode-v2.md](./agents/opencode-v2.md): upstream migration cursor and compatibility boundaries for OpenCode V2
- [agents/pi-roam.md](./agents/pi-roam.md): Pi Roam's two-level SQLite storage, subagent session tree and compatibility boundaries
- [guides/hub-worker.md](./guides/hub-worker.md): deploying, running in the background, switching modes and recovering Hub/Worker (user operations)
- [engineering/testing.md](./engineering/testing.md): test trade-offs and native platform test boundaries
- [engineering/performance.md](./engineering/performance.md): how performance is measured and the manual benchmark entry points
- [engineering/rust-packaging.md](./engineering/rust-packaging.md): platform boundaries and acceptance requirements for native artifacts
- [engineering/release-guide.md](./engineering/release-guide.md): release authorization, product changelog and channel distribution

## Maintenance principles

- Documents record only current facts, design decisions and evidence of external formats. Plans, progress and acceptance notes stay in the PR; delete outdated documents instead of archiving them.
- `node scripts/check-docs-paths.mjs` checks code paths and the entries on this page; `node scripts/check-docs-facts.mjs` checks source facts.
