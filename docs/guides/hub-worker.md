# Using and recovering Hub / Worker

For design decisions and data semantics, see [Hub/Worker design](../design/hub-worker.md).

## Starting

```bash
# Keep the original standalone mode
codesesh

# Queries and Web UI only; does not collect this machine
codesesh hub

# Collect the Hub's own machine: run a separate Worker, also with a pairing token created first
codesesh worker --hub http://127.0.0.1:4521 --pair-token-stdin

# Create a one-time pairing token under "Source nodes" on the Hub, then enter it on another machine
codesesh worker --hub https://history.example.com --name laptop --pair-token-stdin

# After pairing, restart without a token
codesesh worker --hub https://history.example.com
```

Use a fixed Hub address in production. The Hub still listens on loopback by default. To listen externally, use the existing `--host` (comma-separated IPs or host names are supported, such as `127.0.0.1,192.168.1.20,mac.tailnet.ts.net`; all listeners share one port), `--remote-access`, `--tls-cert`, `--tls-key` or `--trust-proxy` and `--public-url` options. A Worker connects only to a Hub on the same machine, a private LAN or a private Tailscale network; public addresses are refused for both HTTP and HTTPS. The address must be loopback, private IPv4, the RFC 6598 shared range (`100.64.0.0/10`, including Tailscale IPv4), IPv6 ULA or link-local, and every address an internal domain resolves to must also qualify. The Worker pins the verified address and bypasses proxies; restart it if the domain's address changes. A Worker does not skip HTTPS certificate validation or follow redirects.

LAN example: run `codesesh hub --host 0.0.0.0 --remote-access` on the Hub (or list `--host 127.0.0.1,<Hub LAN IP>` explicitly), and use `http://<Hub LAN IP>:4521` for Workers on other machines. Pairing and credentials are still required, and the firewall must allow the port. The HTTP connection is not encrypted.

Tailscale examples:
- Direct MagicDNS (existing local `127.0.0.1` and LAN Workers are unaffected): on the Hub, run `codesesh hub start --host 127.0.0.1,<Hub LAN IP>,<node>.<tailnet>.ts.net --remote-access --port 4521`. Other Tailscale devices open the Web UI at `http://<node>.<tailnet>.ts.net:4521/?access_token=<token>`, and remote Tailscale Workers can connect to `http://<node>.<tailnet>.ts.net:4521`. If a userspace implementation forwards inbound traffic directly to `127.0.0.1`, such as Surge's built-in Tailscale with `allow-peer-access`, do not put the Tailscale IP/domain in `--host`; run `codesesh hub start --host 127.0.0.1 --remote-access --port 4521`.
- HTTPS reverse proxy with `tailscale serve` (not exposed to the LAN, automatic certificate): on the Hub, run `codesesh hub start --remote-access --trust-proxy --public-url https://<node>.<tailnet>.ts.net --port 4521` and `tailscale serve --bg http://127.0.0.1:4521`. Browsers and local/remote Workers all use `https://<node>.<tailnet>.ts.net`.

`--agent codex,claudecode` limits what is collected; by default every supported Agent is enabled. A Worker collects all the history it can discover, and the Hub's time window controls queries. A Worker has no Web UI and does not download prices.

A pairing token is valid for 10 minutes and can be used once. Paste it through standard input to keep it out of shell history. The first pairing can also use the `CODESESH_PAIRING_TOKEN` environment variable. Long-lived credentials are stored in the local `worker.db`; the Hub stores only a digest.

## Background services and terminal progress

`codesesh hub` / `worker --hub ...` without an action stays in the foreground. To run in the background:

```bash
codesesh hub start
codesesh hub status
codesesh hub status --watch
codesesh hub open
codesesh hub restart
codesesh hub stop

codesesh worker start --hub https://history.example.com --name laptop --pair-token-stdin
codesesh worker status
codesesh worker restart
codesesh worker stop
```

`start` registers a background task for the current user and saves the executable path, working directory, arguments and allowed source environment variables. The pairing token is stored separately for a short time, deleted after pairing succeeds and never written to the service arguments file. If migration or initialization fails, `status` shows the reason for the last exit.

`start` and `status` show the location of two kinds of log:

- `Service stdout/stderr`: `~/.codesesh/services/hub.log` or `worker.log`. Collects standard output and error of the background process, mainly startup messages, pairing information and some errors. Little output during normal operation is expected.
- `Application logs`: in `~/.codesesh/logs/` by default. Holds structured logs from the application logger. Both Hub and Worker name files `codesesh-<PID>-<run ID>-active.log`, write separately per process and rotate automatically. With `CODESESH_LOG_DIR` set, the background service uses the directory saved at start; a relative path is based on the saved working directory.

Check both when troubleshooting.

When a project or Dashboard query takes more than 500 ms, the structured log records `perf.query` with whether the cache was hit and the time spent waiting to read, reading session heads, reading cost facts and building the response, linked to `http.request` by `request_id`. Building the response includes aggregation; for the Dashboard it also includes active hours and recent file activity queries. `CODESESH_LOG_LEVEL=debug` also records faster queries. The Web event `app.load.done` waits for the first load of sessions, Agents, projects, the Dashboard and bookmarks to finish; failures record `app.load.error`.

A Worker's structured log records connection state changes. `worker.connected` means a connection to the Hub was made or restored. `worker.paused`, `worker.recovery.pending` and `worker.recovery.done` cover pauses and data epoch recovery. `worker.request.failed` records a failed hello, recovery or upload request (an empty `status` means a network-level failure). `worker.scan.failed` records a failed source scan. `worker.lease.unreleased` means the Hub lease could not be released on exit. Error codes from the Hub are recorded in `error_code`; other error text is reduced to a fingerprint by the logging rules.

`start` waits up to about 10 seconds and shows progress; longer initialization continues in the background. `status --watch` follows initialization until the service is ready or the Worker is connected, offline or paused. Ctrl+C stops watching, not the service. Backup progress comes from the actual number of SQLite pages copied. Migration shows the current table and index rebuild stage; stages without a reliable percentage show only activity and elapsed time. Non-interactive output keeps stages, periodic progress and completion messages. A finished backup ends in `.db`; an unfinished copy ends in `.db.partial`.

The Hub's Web service becomes ready and tries to open the browser after the database is initialized. If the browser fails to start, the reason is printed and the console address still works. `start` and `status` print a full, clickable console link. Local access needs no token by default. `--auth` turns authentication on; `--remote-access` requires it by default. On a trusted private network such as Tailscale, or behind a reverse proxy that already authenticates, add `--no-auth` to turn off token checks for browsers/API (it conflicts with `--auth` and does not affect Worker pairing or upload credentials). With authentication on, the console link contains the access token. `--no-open` prevents automatic opening, and `hub open` can open a running background Hub later. An automatic process restart does not open the browser again.

`restart` reuses the saved background configuration. After a stop, `hub start` / `worker start` without configuration arguments also reuse it. If a Worker was only paired in the foreground and has no background configuration, `worker start` and `worker restart` reuse the Hub address and credentials in `worker.db` to create one, without pairing again. Old foreground arguments were not saved, so the first background start configures the collection scope from the current arguments and defaults; pass `--agent` explicitly to limit Agents. To change the service configuration, run `stop`, then `start` with the full arguments. After upgrading the executable, also run `stop` and then `start` with the new binary to register its path again.

| Platform | Current implementation | Boundaries |
| --- | --- | --- |
| macOS | launchd job of the logged-in user | Continues after the terminal exits; restarts after an abnormal exit; needs a GUI user session |
| Linux | systemd user unit | Needs an available systemd user session; restarts after an abnormal exit |
| Windows | Task Scheduler for the current user, InteractiveToken, least privilege | Started in a hidden PowerShell window with logs saved; the user must be logged in; no administrator rights needed |

These commands do not enable starting at boot or login. On Windows this is not a cross-user Windows Service, and running after logout is not supported. `stop` first asks the process to exit normally. A running database operation may need time; a timeout is reported clearly and does not mean the service stopped. If the Windows control endpoint is lost while the task is still running, success is not reported.

The background control endpoint binds only a random loopback port and checks a separate token. Do not share `services/*.json`; these files may contain access credentials and local paths. On Unix they are created with private permissions for the current user; on Windows they inherit the user directory's ACL.

## Switching modes

Standalone and Hub/Worker modes are mutually exclusive in one data directory. The check runs before migration, and `--json` cannot bypass it. A Hub and a separate Worker on the same machine can run together. The Hub never collects; `--scan-local` was removed. Only one Worker may collect per data directory. A registered background service also blocks a standalone start, even if it has exited briefly and is waiting to restart; run the matching `stop` first.

After stopping the Hub and Worker, you can run `codesesh` directly. History and user mappings saved on the Hub are kept. If a same-machine Worker was paired with this Hub, its unacknowledged queue is accepted first and its source ID and scan baseline are used to continue collecting, which avoids a duplicate set of sources. A Hub without a same-machine Worker uses the original `local` source. A machine with only a Worker rebuilds local history from source logs that still exist and keeps the pending upload queue; recovering source text that was deleted after its upload was acknowledged is not promised.

## Upgrading from older versions

Before a role starts, the existing old-path detection and migration runs (the process from PR #651). If an old directory is found, a non-interactive start asks you to stop the old version and confirm with `--migrate-data`; neither Hub nor Worker can bypass this. If migration fails, the role does not start.

The old-path migration marker and the database schema version are checked separately. A machine that completed PR #651 does not migrate the old directory again but may still need a later schema upgrade. Starting again at the current schema does not repeat the backup.

After migration:

- The Hub reuses `codesesh.db` and the user state database, upgrading their schemas to 38 and 4. Old sessions, bookmarks and custom titles all belong to `local`. A pure Hub can browse this history but does not scan automatically.
- A separate Worker collects the local machine. A Worker in the same data directory paired with the local Hub keeps `local` and reads the collection baseline automatically. You do not need `--history`, and the old archive is not uploaded again as another source.
- When a Worker connects to another Hub and finds an old standalone database, you must choose `--history import` or `--history ignore` before the first collection. Import puts local-source sessions from the old database into the upload queue, even if their source logs are gone. Ignore skips only that old archive and still collects discoverable source logs.
- Both choices keep the old database and user state files. A Worker does not upload old bookmarks, custom titles or project groups, and does not clean up the user's old files. An acknowledged upload clears only the Worker's own pending content.

The upgrade changes the SQLite schema. To go back to an old version, restore the full backup from before the upgrade; do not open an upgraded database with an old program.

## Recognizing sources on the same machine

"Same machine" here means sharing one CodeSesh data directory and persistent install identity. It cannot be decided from a loopback address, host name or identical source paths, because proxies and other users may use the same ones.

The Hub creates a private `local-worker-key`. When pairing, a Worker creates an HMAC proof over the Hub identity, the one-time token and its own upload stream. The Hub assigns the reserved `local` source only after verifying it, and still requires a valid pairing token. The proof does not send the private key, and a wrong proof cannot obtain the local source. Other machines/data directories remain separate sources.

A same-machine Worker reads the Hub's old database read-only and saves its own session baseline and checkpoint in a transaction, without changing the Hub archive or creating an import queue. All later changes go to the Hub through the ordinary sync interface. If uploads are unacknowledged or recovery is in progress, the old database does not overwrite that Worker state. A changed Hub data generation still follows the original recovery process. Pairing the same local source again replaces the credentials and keeps the history and user mappings of `local`.

After upgrading, restart the Hub before starting the Worker to load support for the local identity. Duplicate data that an old implementation imported under another source ID is not deleted or merged automatically.

## Sync and status

During an ordinary network loss or Hub stop, the Worker keeps scanning and writes changes durably to `worker.db`. While a Hub shuts down, a handshake or upload may receive a retryable 503. The Worker catches up after the Hub returns. The first version has no backlog limit; a real disk write failure keeps the original checkpoint and reports an error. A clear version mismatch, rejected credential or stream conflict pauses upload and collection, keeps the queue and retries the handshake infrequently. The pause reason is saved across process restarts.

Body changes use complete snapshots in chunks of 256 KiB of raw data. Metadata such as titles is uploaded separately without the body. The first version has no patch optimization for appended messages, so check bandwidth in a real environment when large sessions are appended often.

The Hub commits content and the acknowledged watermark in one transaction. The Worker acknowledges only when sequence, stream and digest match. Chunks are kept until the whole snapshot is committed and acknowledged, even if they were acknowledged individually, so they can be replayed during recovery. After acknowledgment the Worker keeps a light scan baseline. The SQLite file does not necessarily shrink at once; free pages are reused.

Heartbeats run every 15 seconds, or every 60 seconds after a version or credential pause. Workers use the same file watching as standalone mode and rescan only Agents with detected changes, at least 5 seconds apart per Agent. Agents with unfinished history continue page by page, and failed Agents retry every 5 seconds. If watching cannot start, all Agents are polled every 5 seconds. Scans process Agents one by one in a separate blocking task and do not block heartbeats or backlog uploads; one failed Agent does not stop the others. After recovery, a rescan or a pause, old scan results do not advance the new checkpoint. Retries use backoff with random delay. Each Worker has one upload in flight and sends the next immediately after acknowledgment; when the queue is empty it waits for scans or recovery to produce data. The Hub handles at most 8 uploads at once and returns a retryable response when busy. Control requests share the single writer with uploads but have reserved queue space.

A process instance of one node holds a 60-second active lease, which stops two processes from writing after Worker state is copied. A normal Worker stop releases its own lease. If that fails because the Hub is down, the Hub clears leases left by its last process while holding the exclusive process lock and before accepting requests, so stopping the Hub first and starting the Worker first also recovers. If the Hub keeps running and the Worker failed to release its lease, you must wait for it to expire. An instance conflict asks for a retry after 2 seconds, and the Worker adds a small random delay instead of pausing for a fixed minute. Node identity, upload acknowledgment and the persistent queue are unchanged. Do not delete databases to get around this protection.

The node list is queried every 5 seconds and updates the offline check separately. A node shows as offline after more than 60 seconds without a heartbeat or upload. During ordinary foreground browsing, offline status appears about 60–65 seconds after the last contact and clears on a new heartbeat.

The node list shows queued batches, bytes, the oldest backlog time, and the last contact and acknowledgment times. Collection details include the current Agent, the last successful scan time and errors for each Agent, with suggested actions. An Agent without changes is not scanned, so its success time does not advance; success times survive Worker restarts. Collection status shows when the Hub received the report, and status older than 60 seconds is not treated as live. When an old Worker does not report, the details are clearly shown as unavailable. The batch count is a number of protocol operations, not sessions or messages. While offline, numbers come from the last heartbeat and do not represent the machine's current backlog.

## Versions and rescans

A Worker's product version must be between the Hub's declared minimum and the Hub's current version and must pass the protocol and payload version checks. The initial minimum is `1.1.1`; later releases must maintain it explicitly. Upgrade the Hub before Workers. Prerelease versions pair only with exactly the same version.

"Source nodes" can start a rescan for one or all paired, unrevoked Workers and choose the Agents. An empty scope means every Agent enabled when each Worker started. If an Agent is not enabled or the parser revision does not match, the task fails with a reason and cannot show success.

Tasks are saved on the Hub and claimed by offline Workers when they return. An unfinished manual task for the same node and Agent scope is reused instead of queued again. Only a task that has not been dispatched can be canceled; the Hub marks it at dispatch so cancel and claim cannot both happen. The panel shows active tasks and queue counts first and loads history by page; node polling returns only active tasks and each node's most recently finished task. One task does not reset scanning twice. It completes only when scanning has finished and the Hub has acknowledged its upload watermark. Ordinary parser revision changes use the scanner's existing baseline invalidation.

A task shows its trigger, such as manual, Hub data recovery or Worker replacement. Through optional collection status, a Worker reports the checkpoint progress of one unfinished Agent, showing source items scanned and the total for this round. A source item may be a file or a session in a database; it is not an upload batch or an overall percentage. Only unexpired online progress matching the current task ID is shown. When an old Worker does not report, unfinished Agents are still shown. After scanning, the task shows that it is waiting for upload acknowledgment, using the node's pending batches and bytes.

Same-machine and remote Workers use the same upload, acknowledgment, heartbeat and persistent rescan mechanisms. The Hub no longer has a built-in collector.

## Source isolation

Session identity combines the source node, Agent and source session ID. Sessions with the same ID and project path on two machines are not merged. Old local sessions keep their URLs; remote session paths add `/nodes/{node}/...`.

The Hub manages bookmarks, custom titles and project groups; source title updates and rescans cannot overwrite user mappings. A path only describes the source machine. Actual images, attachments and files are not transferred. Buttons for continuing a session on the Hub machine are hidden for remote sessions.

The source node panel shows status in a Hub / Worker connection overview. Select a node to see its backlog, last heartbeat, compatibility and rescan tasks. Session browsing stays on the main page and is switched with the source filter. A rescan chooses Agents and confirms target nodes in a dialog; bulk rescans and revoking access also require confirmation. The pairing dialog separates this machine, LAN and public network, and prefills a configured public address. You can choose foreground or background service to generate the matching command; starting at login is not enabled. The dialog confirms success from the result for the current token and shows the source ID; an expired token can be regenerated there. Copying the pairing code shows "Copied" on success or a prompt to copy by hand on failure, and is disabled after expiry.

Renaming a node does not change its identity. When the Hub address changes, start the Worker with the new `--hub` address. The Worker uses its credentials to verify that it is the same Hub, then saves the address.

Revoking a node only rejects later access. Archived history is kept, and earlier replacement tokens stop working.

To change machines or recover lost Worker credentials, choose "Replace Worker" on the original node, confirm to create a one-time token bound to that source, then run the pairing command on the replacement. The token is valid for 10 minutes, and creating another one invalidates the node's previous replacement token. Creating a token does not interrupt the old Worker. Only after the replacement pairs successfully are credentials rotated, the old instance's lease released and a rescan scheduled. The old credentials, and old requests still queued, cannot write any more. The source ID, node name, archive, and bookmarks, titles and groups on the Hub stay the same. A revoked node can also regain access with a new replacement token. The local `local` source still requires install proof from this Hub's data directory and cannot be claimed by another machine.

Ordinary "Add Worker" pairing still creates a new remote source. If you really need to pair again, create a new token and pass `--pair-token-stdin` or `--pair-token` explicitly on the paired Worker. The new source identity does not claim the old node. Pending content is kept and renumbered, and a recovery rescan starts. The old node's history keeps its old identity, so pairing again may make the same source history appear a second time as a new source. That is the result of explicitly creating a new source.

## Recovering Hub data

Files are in `~/.codesesh`:

| File | Purpose |
| --- | --- |
| `codesesh.db` | Hub sessions, search, sync watermarks, recovery generation and tasks |
| `hub-control.db` | Paired nodes, credential digests and revocation state, stored separately |
| `hub-identity` | The Hub's install identity |
| `local-worker-key` | Private key for same-machine proof; never sent over the network |
| `state.db` | Bookmarks, custom titles, model price overrides and so on, in the current standalone layout |
| `worker.db` | Binding, scan baseline and unacknowledged content used only by a Worker |

To back up, stop CodeSesh first, then copy all of `~/.codesesh`, including any SQLite WAL/SHM files. Do not treat a copy of some active SQLite files as a consistent backup. Source logs are not part of a CodeSesh backup.

To recover:

1. Stop the Hub, restore the full backup and keep the correct `hub-identity`, `hub-control.db` and user state.
2. Start once with `codesesh hub --recover-data` to create a new data generation. Do not pass this option on later ordinary starts.
3. When a Worker finds the new generation, it replays the unacknowledged content it kept, then rescans readable source history.
4. Check recovery tasks, backlog and the number of missing bodies in the node panel; do not rely on online status alone.

If only the content database is lost and the identity and pairing registry still exist, a new data generation is created automatically and the original node identities are reused. An ordinary restart does not change the generation.

After restoring an old backup, received watermarks cannot always reveal the loss, so `--recover-data` is required. If the full identity or credential registry is also lost, you must pair again explicitly. If a Worker acknowledged and cleared a body and its source log was also deleted, only a Hub backup can restore it; a rescan cannot be guaranteed to recover data that no longer exists. Metadata received without a body during recovery, or a differential snapshot that cannot be applied because the Hub lacks its baseline, is kept as a record to repair and the missing count is shown. It clears when a complete snapshot of that session arrives.

## Interfaces and boundaries of the current implementation

Worker endpoints are `POST /api/worker/pair`, `hello`, `upload` and `recover`. Management endpoints are `/api/nodes`, `/api/nodes/pairing-token`, `/api/nodes/rescan`, `/api/nodes/{node}/name` and `/api/nodes/{node}/revoke`. Workers and browsers have different authorization boundaries.

System-level resident services, starting at boot, general message middleware, multiple Hubs, replica election, attachment transfer, a remote shell and automatic deletion of old archives are outside the scope of the first version.
