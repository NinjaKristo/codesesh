# CodeSesh Hub / Worker design and data semantics

This document records the data semantics, recovery boundaries and security constraints of multi-machine collection. For exact commands, routes, tables and protocol types, the code in `crates/codesesh-core/src/sync/`, `crates/codesesh-cli/src/worker/` and `crates/codesesh-cli/src/http/` is the authority. For steps, see [guides/hub-worker.md](../guides/hub-worker.md).

## Role boundaries and session identity

- **Strict separation**: the Hub only receives, persists, prices, searches, aggregates, keeps user state, manages nodes and serves the Web UI. It never runs a collector. A Worker only discovers and parses locally, persists incremental state and the outbox, sends heartbeats and uploads batches over HTTP(S). It runs no query service, builds no FTS and looks up no prices.
- **Same-machine collection**: the Hub's machine is also collected by a separate Worker process. When pairing, a same-machine Worker uses an HMAC with the Hub's private local key to bind the Hub identity, pairing token and upload stream, and after verification keeps the reserved `local` source node identity (a loopback address alone does not prove same-machine). It reads the old database only to build an incremental baseline and does not import old history again.
- **Exclusive with standalone**: one source identity and one data directory cannot run standalone mode and Hub/Worker together; process locks enforce this.
- **Composite identity**: the logical primary key is `(source_node_id, agent_name, source_session_id)`. Machine name, IP, Hub URL, local path, title and product version are not node identity. Pairing again after losing the local identity does not merge with or claim an old node by machine name. Source node exists, collection enabled, online and sync complete are four independent states.

## Data ownership and archive semantics

- **The Worker owns source facts**: model, provider, messages, tool results, tokens, source-recorded cost, times, paths, source titles and raw metadata.
- **The Hub owns derived data and user state**: estimated cost, search indexes, aggregates, bookmarks, custom titles (shown in preference to source titles), project groups and model price overrides. A rescan must not overwrite user state.
- **Archive retention**: a vanished source file, an offline node, revoked credentials or a session missing from one scan never deletes history the Hub already received. Only a valid replacement whose completeness can be proven may correct parsed results; a failed read or half a file must not overwrite full history.
- **Project isolation**: project identities and sessions are not merged across machines because directory names match.

## Upload protocol, ordering and durability

- **Persistent Worker outbox**: collected results are first written to the local outbox and collection checkpoint in a transaction, then uploaded by sequence number. Outbox items are cleared only after the Hub confirms a durable commit (the contiguous acknowledged watermark). The first version sets no backlog limit.
- **Hub transactions and idempotency**: in a single-writer transaction with `synchronous=FULL`, the Hub checks the upload stream/batch sequence, commits sessions and derived indexes, and advances the acknowledged watermark. Old streams, stale sequence numbers and duplicate batches are handled idempotently or rejected explicitly, never applied out of order.
- **Heartbeats and backoff**: a heartbeat only exchanges state, compatibility information and control instructions and **does not acknowledge data**. Network errors, 5xx, 429 and backpressure are retried with backoff. An incompatible version stops collection and upload, keeps the queue and rechecks infrequently. 401/403 credential revocation stops retries.

## Full rescans and Hub recovery boundaries

- **A full rescan does not clear the database**: whether triggered by a parser revision or by the Hub, it only updates or adds source data that is still readable and does not delete archived history.
- **Identity is separate from data generation**: `hub_id` identifies the paired Hub; `hub_data_epoch` identifies the generation of its durable data and acknowledged watermarks. An ordinary restart changes neither. Rebuilding the database rotates `hub_data_epoch`. When a Worker's handshake finds a new generation, it pauses the old stream, repackages unacknowledged outbox items into a new stream in a fixed order, then continues with a rescan. Requests on the old stream are always rejected. A changed `hub_id` requires pairing again.
- **Limits of restoring old backups**: a supported restore must explicitly rotate `hub_data_epoch`. If database files are simply overwritten, the watermark regression check detects only some cases and cannot guarantee every rollback is found.
- **What can be recovered**: an ordinary Hub stop loses neither committed history nor the unacknowledged queue. If the Hub loses its database, only data still in source logs or a Worker's unacknowledged queue can be recovered; without either copy, only a backup helps. Logs cleaned upstream while a Worker was stopped cannot be guaranteed.

## Pairing and security boundaries

- **One-time token**: high entropy, short-lived, consumed atomically to create separate node credentials, with rate limits and a request body limit. If a response is lost, the same token must not issue several valid credentials, and long-lived plaintext secrets must not stay in a replayable response cache. Tokens are passed interactively or by stdin to stay out of shell history.
- **Least-privilege credentials**: each Worker can only write its own source, report state and claim its own tasks. It cannot read all sessions, change user state or reach management endpoints. The Hub stores only credential digests. Credentials travel in the auth header, and revocation applies immediately.
- **Network and content boundaries**: a Worker connects only to the local machine or a private network and refuses public addresses, over HTTP or HTTPS; pairing is always required. Uploaded content is untrusted: a source path is displayed only as a string and never makes the Hub read a local file with that path or run a remote command. A Worker accepts only a limited set of rescan instructions.
- **Copied credentials**: a local process lock and the Hub's single active upload stream reject concurrent impersonation. A cloned machine must generate a new identity and pair again.

## Migrating old standalone data

- Before starting any role, the unified data directory migration check must run (see [sqlite-storage.md](./sqlite-storage.md)); an empty new directory does not skip it.
- Turning an old standalone install into a Hub keeps all history and user state under `local`. Turning it into a Worker lets the user choose explicitly whether to import existing sessions; old user state is not merged into a remote Hub automatically. Cleaning old data and importing it are separate decisions, and data that was not imported is not deleted by default.
