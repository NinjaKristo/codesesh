import { localeConfig, locales, siteUrl, type Locale } from "./landing";

export interface ChangelogHighlight {
  title: string;
  description: string;
}

export interface ChangelogRelease {
  version: string;
  date: string;
  title: string;
  summary: string;
  direction: string;
  highlights: ChangelogHighlight[];
}

interface ChangelogCopy {
  meta: {
    title: string;
    description: string;
  };
  navigation: string;
  hero: {
    title: string;
    body: string;
  };
  latest: {
    label: string;
    title: string;
    link: string;
  };
  release: {
    historyLabel: string;
    changed: string;
    direction: string;
    details: string;
  };
  page: {
    eyebrow: string;
    home: string;
    breadcrumb: string;
    latestVersion: string;
    included: string;
    since: string;
    allReleases: string;
    jump: string;
    index: string;
    latestBadge: string;
    expand: string;
    collapse: string;
    items: string;
    itemsOne: string;
  };
  releases: ChangelogRelease[];
}

export const changelogRoutes = {
  en: "/changelog/",
} satisfies Record<Locale, string>;

export const changelogCopy = {
  en: {
    meta: {
      title: "CodeSesh Changelog | Product Updates and Direction",
      description:
        "Read the CodeSesh changelog to see what changed, why each release matters, and how the local AI coding history viewer is becoming faster and safer.",
    },
    navigation: "Changelog",
    hero: {
      title: "What changed, and where CodeSesh is going",
      body: "The CodeSesh product changelog explains user-visible improvements in plain language. Each release covers what changed, why it matters for local AI coding history, and the product direction behind the work.",
    },
    latest: {
      label: "Latest update",
      title: "Follow the product, not the commit log.",
      link: "Read the product changelog",
    },
    release: {
      historyLabel: "Release history",
      changed: "What changed",
      direction: "Product direction",
      details: "Technical release details",
    },
    page: {
      eyebrow: "Product progress and direction",
      home: "Home",
      breadcrumb: "Breadcrumb",
      latestVersion: "Latest version",
      included: "Releases covered",
      since: "Since v{version} ({date})",
      allReleases: "View all releases on GitHub",
      jump: "Jump to a version",
      index: "Version index",
      latestBadge: "Latest",
      expand: "Show this release",
      collapse: "Hide",
      items: "{count} items",
      itemsOne: "{count} item",
    },
    releases: [
      {
        version: "1.6.0",
        date: "2026-12-21",
        title: "Terminal usage reports, sharper agent replay, faster queries, and WCAG 2.2 polish",
        summary:
          "CodeSesh 1.6.0 adds a read-only codesesh usage CLI command for terminal token and cost tables, improves transcript fidelity across seven coding agents, speeds up search, scanning, model breakdowns, and Hub delta sync, adds memory and quota bounds against oversized archives or uploads, and refines the Web UI with calmer layouts, optional tactile audio, and stronger WCAG 2.2 accessibility.",
        direction:
          "Keep local coding history accurate across every supported agent, fast as archives grow, safe against malformed inputs, and comfortable to navigate from both the terminal and the browser.",
        highlights: [
          {
            title: "Daily, weekly, monthly, and session usage from the terminal",
            description:
              "Run codesesh usage directly from your shell to print formatted token and cost tables or machine-readable JSON with optional per-model breakdowns, timezone selection, and agent or project filters that match the Web Dashboard without starting the server.",
          },
          {
            title: "More complete transcripts across seven coding agents",
            description:
              "Codex reconciles async tools, background PTYs, and multi-agent messages; Antigravity captures planner reasoning and error notices; Grok links subagents and fixes rewind stats; Pi handles context edits, reasoning, images, and codemode; OpenCode V2 reads session parts; DeepChat resolves cached images and subagents; and T3 prompt wrappers and synthetic zero-token records are cleaned up.",
          },
          {
            title: "Faster search, scanning, model drill-downs, and safer sync",
            description:
              "Full-text, CJK, and model-filtered queries avoid redundant scans, Codex and Claude Code parse and scan in parallel, Hub commits deltas incrementally without re-reading unchanged history, and bounded Zstd decompression plus Hub upload quotas protect local memory and disk.",
          },
          {
            title: "Cleaner panels, tactile feedback, and WCAG 2.2 accessibility",
            description:
              "Pricing, Nodes, Search, and Session panels cut visual clutter alongside flip-aware menus, tactile illustrations, and toggleable Web Audio feedback. Light-mode contrast meets WCAG AA, focus rings stay consistent, mobile dock trays trap focus properly, and single-key shortcuts can be toggled in preferences.",
          },
        ],
      },
      {
        version: "1.5.5",
        date: "2026-12-11",
        title: "CLI queries, local MCP server, instant command palette, and sharper workspaces",
        summary:
          "CodeSesh 1.5.5 brings local AI coding history directly to your terminal and coding agents with read-only search/show commands and a stdio MCP server, upgrades Cmd/Ctrl+K into a floating instant command palette with live preview, enriches the Dashboard with recent sessions and work types, compacts session headers while refining text overflow, and bounds SQLite WAL disk growth.",
        direction:
          "Make past coding sessions effortlessly reachable wherever you work—inside the browser, from the terminal, or directly inside your AI coding agent—while staying strictly read-only and light on local resources.",
        highlights: [
          {
            title: "Read-only CLI queries and local stdio MCP server",
            description:
              "Run codesesh search and codesesh show right from your shell, or connect AI coding agents via codesesh mcp to search sessions, read transcripts, list projects, and inspect file history without modifying any original agent files.",
          },
          {
            title: "Floating instant command palette with live preview",
            description:
              "Press Cmd/Ctrl+K anywhere in the Web UI to search live without leaving your current page. Empty queries surface recent sessions, bookmarks, and quick navigation, desktop screens show a live preview pane, and Shift+Enter escalates to full-page search.",
          },
          {
            title: "Richer Dashboard, compact session headers, and cleaner overflow",
            description:
              "The Dashboard now shows recent sessions and a clickable work-types breakdown alongside a standalone Pricing button. Session details merge stats and Markdown export into a slim top ribbon, while long paths, model names, breadcrumbs, and chip strips truncate cleanly with tooltips only when clipped.",
          },
          {
            title: "Bounded WAL disk usage, quieter Git probing, and JSON service status",
            description:
              "SQLite caches cap WAL retention to 8 MiB after checkpoints, project scanning skips unnecessary Git subprocesses, and codesesh hub/worker status --json returns reliable machine-readable output for scripts and automation.",
          },
        ],
      },
      {
        version: "1.5.4",
        date: "2026-12-04",
        title: "Mobile PWA experience, Tailscale multi-host access, and faster, steadier pages",
        summary:
          "CodeSesh 1.5.4 brings a mobile-first web experience with floating bottom navigation and an installable PWA shell, adds multi-host binding, Tailscale remote access support, and an opt-in --no-auth mode for private networks, makes dashboard, project, search, and session loads significantly lighter and faster, and eliminates visual layout shifts across the web console and product site.",
        direction:
          "Make local AI coding history comfortable to browse from both desktop and phone over your own network, while keeping every view fast to open and visually steady.",
        highlights: [
          {
            title: "Mobile Web UI with floating dock and PWA shell",
            description:
              "Phones get a frosted floating bottom dock for Search, Dashboard, Projects, and Bookmarks that folds into a compact pill as you scroll, a dedicated session dock for navigation, filters, files, and in-place find, reliable scroll restoration, and an installable PWA shell with dynamic light/dark theme colors.",
          },
          {
            title: "Multi-host binding, Tailscale support, and --no-auth",
            description:
              "Bind one CodeSesh instance to multiple loopback, LAN, and Tailscale MagicDNS addresses via comma-separated --host values, let Workers connect over Tailscale's 100.64.0.0/10 range, and optionally disable browser token checks with --no-auth on trusted private networks or behind authenticating reverse proxies.",
          },
          {
            title: "Lower backend latency, smaller bundles, and fewer wire bytes",
            description:
              "Compact cost-fact aggregation, indexed snapshot lookups, pre-read ETag 304 responses, deferred session-list loading, lighter popovers, and post-load SSE reconciliation cut server work and transfer size across the dashboard, project list, search, and session replay.",
          },
          {
            title: "Layout-shift fixes across the console and site",
            description:
              "Stable scrollbars, matched loading skeletons, fallback font metrics, fixed-width action buttons, out-of-flow notices, EXIF-aware inline image sizing, and chart headroom fixes keep pages from jumping as content loads.",
          },
        ],
      },
      {
        version: "1.5.3",
        date: "2026-11-29",
        title: "Quieter background watching, faster incremental scans, and new agent guides",
        summary:
          "CodeSesh 1.5.3 cuts idle watcher work and repeated rescans across macOS, SQLite-backed agents, and large transcript folders by indexing active watch sets, storing source fingerprints incrementally in SQLite, reading local Git remotes directly, and keeping more active session checkpoints in memory. The product site also adds Cursor, OpenCode, and Gemini CLI session history guides.",
        direction:
          "Keep local AI coding history discovery quiet in the background and fast on warm restarts, even as transcripts and SQLite conversation databases grow into the thousands.",
        highlights: [
          {
            title: "Lower idle CPU in macOS file watching",
            description:
              "Watchers now cache watch roots and separate active files from cold SQLite histories instead of scanning every known path every two seconds. Cold SQLite sweeps run on a slower cadence while newly active Antigravity databases are promoted immediately for responsive live updates.",
          },
          {
            title: "Incremental fingerprints and fewer redundant rescans",
            description:
              "Per-file and per-session fingerprints move into dedicated SQLite tables with incremental updates, Unix file stamps survive reboots and metadata-only changes, unchanged SQLite sources are skipped on warm restarts, and Claude Code and Codex keep more active transcript checkpoints in memory.",
          },
          {
            title: "Direct local Git lookup and new agent history guides",
            description:
              "Project identity resolution reads standard local Git config files directly without spawning git subprocesses, while Antigravity live refreshes diff summary changes into targeted session reads. The product site adds English, Chinese, and Japanese guides for Cursor, OpenCode, and Gemini CLI.",
          },
        ],
      },
      {
        version: "1.5.2",
        date: "2026-11-27",
        title: "Clearer Antigravity tool replay and quieter profile watching",
        summary:
          "CodeSesh 1.5.2 shows real execution statuses and structured inputs and outputs for Antigravity built-in and MCP tools, links subagent child sessions, and stops background watchers from reacting to unrelated Antigravity scratch and log files. The product site also gets a redesigned landing hero and footer.",
        direction:
          "Make every supported agent's session replay readable without guesswork while keeping background discovery quiet even when agents write heavily to disk.",
        highlights: [
          {
            title: "Accurate Antigravity tool statuses and structured cards",
            description:
              "Antigravity sessions now map running, completed, and failed tool statuses instead of leaving them unknown, render structured inputs and outputs for built-in and MCP tools, unwrap response timestamps, and separate requested edits from confirmed results when a write fails.",
          },
          {
            title: "Subagent links and complete file activity",
            description:
              "Subagents launched through invoke_subagent link cleanly from their parent Antigravity session, file edits and reads appear in file activity summaries, and fully parsed sessions no longer show a partial-import banner.",
          },
          {
            title: "Lower background watcher churn on Antigravity profiles",
            description:
              "Workers and standalone watchers now monitor only each profile's conversation databases and history files instead of recursively watching high-churn brain and log directories, avoiding unnecessary rescans.",
          },
        ],
      },
      {
        version: "1.5.1",
        date: "2026-11-24",
        title: "Faster page loads, smaller cache, and lighter background sync",
        summary:
          "CodeSesh 1.5.1 makes local AI coding history noticeably faster to open, search, and browse on large caches, compresses stored message text to save disk space, and cuts Worker-to-Hub sync traffic and service log noise. It also restores accurate message counts for Kimi sessions and adds dedicated Claude Code and Codex session history guides.",
        direction:
          "Keep local AI coding history fast, compact, and quiet in the background so CodeSesh stays effortless to open even after months of sessions across multiple machines.",
        highlights: [
          {
            title: "Faster search, analytics, and page loads",
            description:
              "Indexed message lookups and scoped cost queries speed up search, file activity, Dashboard, and project views on large histories. Precompressed Web assets, zstd API compression, inline config bootstrap, and lazy-loaded language packs reduce cold-load and reload transfer size.",
          },
          {
            title: "Smaller cache footprint on disk",
            description:
              "Stored message text is compressed with zstd in resumable background batches without rebuilding tables, while a partial index lets unmatched-pricing checks skip scanning full session metadata.",
          },
          {
            title: "Lighter Worker sync and quieter service logs",
            description:
              "Small Worker session updates now travel inline in a single commit request while staying compatible with older Workers. Routine fast Worker heartbeats move to debug logs, repeated scan errors are throttled, and managed service logs rotate automatically above 5 MiB.",
          },
          {
            title: "Accurate Kimi message counts and new history guides",
            description:
              "Cached Kimi sessions reparse on refresh so their message counts reflect actual parsed messages instead of zero. The site also adds dedicated guides for finding and reusing Claude Code and Codex session history.",
          },
        ],
      },
      {
        version: "1.5.0",
        date: "2026-11-20",
        title: "Find inside a session and return to your search",
        summary:
          "CodeSesh 1.5.0 lets you search within one AI coding session, move between parent and child sessions, and come back to the same global search results with the browser's Back button. Code identifiers are easier to find, sessions export as Markdown files, and long sessions, large histories, and always-on Hub and Worker setups do less repeated work.",
        direction:
          "Make it faster to go from a vague memory to the exact message, and keep the local history responsive as it grows across projects and machines.",
        highlights: [
          {
            title: "Find within a session",
            description:
              "Press f to search the open session, including collapsed tool output, reasoning, plans, and messages that have not loaded yet. Step through matches with Enter; matched cards open automatically. Child sessions link back to their parent, and parents list every child.",
          },
          {
            title: "Keep search results and find code by name",
            description:
              "Search terms and filters stay in the URL, so Back returns to your results after opening a session. Matches are highlighted in code and tool output, and a search for auth also finds useAuth and auth_token.",
          },
          {
            title: "Reuse sessions as Markdown",
            description:
              "Copy a single message or download a whole session as a .md file. Code blocks show their language and a copy button, and explicit web links open in a new tab while remote images stay blocked.",
          },
          {
            title: "Sort projects and drill into charts",
            description:
              "Sort all projects by recent activity, session count, or cost. Click a day, agent, or model on the Dashboard to narrow the view, and update model prices from the pricing drawer whenever you need to.",
          },
        ],
      },
      {
        version: "1.4.7",
        date: "2026-11-17",
        title: "Price custom models and find Antigravity Desktop history",
        summary:
          "CodeSesh 1.4.7 lets you set prices for model aliases and unlisted models, brings Antigravity Desktop into local AI coding history search, and preserves project context when a worktree disappears. Pricing rules stay available while unmatched usage is counted in the background.",
        direction:
          "Make cost estimates usable across model catalogs and custom gateways, while keeping session history connected to its recorded project and time.",
        highlights: [
          {
            title: "Set prices for the models you use",
            description:
              "Map a model alias to a catalog model or enter your own token rates, including zero rates for free models. Recalculate saved estimates in standalone or Hub mode without rescanning source history, and keep your rules when clearing the cache.",
          },
          {
            title: "Manage pricing without waiting for counts",
            description:
              "Saved rules load independently of unmatched-model statistics. Background counts show whether they are pending, updating, failed, or confirmed, and large-history queries avoid repeated metadata processing.",
          },
          {
            title: "Search Antigravity Desktop conversations",
            description:
              "Discover the new SQLite conversation format alongside your other Agents, with Desktop and CLI history kept separate. Browse recorded tools, usage, and child sessions; legacy .pb history remains unsupported.",
          },
          {
            title: "Keep project and date context",
            description:
              "Codex and Grok sessions can recover project identity from recorded Git remotes after a directory disappears. T3 Antigravity sessions stay in their project, and messages, session updates, thread turns, and receipts show full local dates and times.",
          },
        ],
      },
      {
        version: "1.4.6",
        date: "2026-11-14",
        title: "More complete tool results and task history",
        summary:
          "CodeSesh 1.4.6 preserves more recorded tool output, errors, and delegated task context in session replay. It also collects T3 Code's isolated Antigravity history and restores recorded Pi fork and clone relationships.",
        direction:
          "Make local AI coding history useful for checking what happened: keep requests, recorded results, and task relationships visible, and leave missing evidence unknown.",
        highlights: [
          {
            title: "Read the captured output and errors",
            description:
              "Tool cards retain source-code escapes, file content, edit failures, read ranges, exit codes, and truncation details across affected Agents. You can distinguish requested changes from recorded results without losing the original input.",
          },
          {
            title: "Follow delegated work with its context",
            description:
              "More task cards show full requests and replies, recorded answers, and todo states. DeepChat child-task results are easier to read, OpenCode task links lead to their child sessions, and Grok background launch receipts stay separate from task outcomes.",
          },
          {
            title: "Find Antigravity history created through T3 Code",
            description:
              "Isolated Antigravity ACP profiles join CLI history in the same Agent entry. Sessions use recorded workspace context to select their project, and replay keeps confirmed tool text, explicit errors, and child-agent names.",
          },
          {
            title: "Keep Pi results and session lineage",
            description:
              "Pi cards preserve written content, Agent replies, and execution details. Recorded fork and clone relationships connect sessions and refresh when parent records change, without presenting a fork as a delegated task.",
          },
        ],
      },
      {
        version: "1.4.5",
        date: "2026-11-11",
        title: "Clearer tool outcomes and session navigation",
        summary:
          "CodeSesh 1.4.5 shows tool outcomes and pending plan approvals more accurately, keeps loaded sessions readable when a refresh fails, and makes search and sub-sessions easier to navigate.",
        direction:
          "Keep local AI coding history faithful to what the Agent recorded, and keep it readable while collection and live updates continue.",
        highlights: [
          {
            title: "Tool and plan states backed by the source",
            description:
              "Empty tool results now complete their calls, Kimi failures are recognized, and older unfinished calls become unknown. Plans without a recorded approval decision stay pending, and Codex plans remain in the turn that proposed them.",
          },
          {
            title: "Keep reading through a failed refresh",
            description:
              "A background refresh failure no longer removes the session you already opened. Loading all messages stops if a page fails, and a complete session list no longer appears incomplete during a refresh.",
          },
          {
            title: "Easier search and sub-session navigation",
            description:
              "Leave search with a clickable Esc button, and see sub-session counts and indent guides directly in the session tree. Session menu controls keep their styling in every language.",
          },
          {
            title: "More accurate multi-machine collection status",
            description:
              "Workers show when they are connecting or recovering, history still being collected stays incomplete, and dispatched rescans can be cancelled when a Worker stops responding.",
          },
        ],
      },
      {
        version: "1.4.4",
        date: "2026-11-03",
        title: "Faster catch-up after reconnecting",
        summary:
          "CodeSesh 1.4.4 brings the Web UI back in sync sooner after the live connection drops, keeps session refreshes out of session-open logs, and makes the product site download less font data.",
        direction:
          "Keep browsing local AI coding history responsive while sessions change in the background, and keep the logs used to measure that responsiveness accurate.",
        highlights: [
          {
            title: "Quicker sync after a reconnect",
            description:
              "When the live connection comes back, CodeSesh refreshes sessions and the rest of the page at the same time and skips duplicate requests, so the synchronizing notice clears sooner.",
          },
          {
            title: "Accurate session-open logs",
            description:
              "Updates to an open session are logged as refreshes, so open counts and open times reflect only the sessions you actually open.",
          },
          {
            title: "Lighter product pages",
            description:
              "The product site loads only the font characters its pages use, cutting font data per page by about 44%.",
          },
        ],
      },
      {
        version: "1.4.3",
        date: "2026-10-25",
        title: "Pi history keeps syncing, with a quieter interface",
        summary:
          "CodeSesh 1.4.3 keeps collecting Pi and oh-my-pi sessions when the pi-subagents extension writes delegate transcripts, and removes labels and descriptions that repeated what the page already shows.",
        direction:
          "Keep AI coding history collection working as Agents add new files of their own, and let the layout explain the page so your sessions get the attention.",
        highlights: [
          {
            title: "Pi collection no longer stalls on subagent files",
            description:
              "Delegate transcripts from the pi-subagents extension no longer make every refresh fail, so new Pi and oh-my-pi sessions keep appearing as you work.",
          },
          {
            title: "Less repeated text",
            description:
              "The Overview, project, session, and search pages drop captions that restated titles or the page bar. Counts and limits appear only when they tell you something, and messages with no cost no longer show a stray 0.",
          },
        ],
      },
      {
        version: "1.4.2",
        date: "2026-10-21",
        title: "Safer connections and no leftover temporary databases",
        summary:
          "CodeSesh 1.4.2 stops trusting compromised eMudhra certificates during pricing refreshes and multi-machine sync, and removes the temporary database that codesesh --no-cache creates when the run ends.",
        direction:
          "Protect the connections and local files that carry your AI coding history, and leave nothing behind that a run no longer needs.",
        highlights: [
          {
            title: "Reject compromised certificates",
            description:
              "Pricing refreshes and Worker-to-Hub sync over HTTPS no longer accept certificates from eight eMudhra intermediate CAs whose private keys were disclosed. Earlier versions remain affected until you upgrade.",
          },
          {
            title: "Clean up after --no-cache runs",
            description:
              "Runs with --no-cache delete their temporary database when they exit, including after startup errors or a cancelled start, so repeated runs no longer accumulate large files in the temporary directory.",
          },
        ],
      },
      {
        version: "1.4.1",
        date: "2026-10-17",
        title: "Faster Chinese search and less work while idle",
        summary:
          "CodeSesh 1.4.1 makes Chinese session search faster on large local AI coding histories, reduces background scanning and retained memory, and keeps live updates from piling up during slow requests.",
        direction:
          "Keep the cost of collecting and browsing history proportional to actual changes, while preserving search accuracy and recorded context.",
        highlights: [
          {
            title: "Find Chinese history with fewer reads",
            description:
              "Chinese searches confirm matching text only for the sessions needed to fill the results, preserving exact matches and ordering while avoiding unnecessary reads across large histories.",
          },
          {
            title: "Do less work in the background",
            description:
              "Workers scan sources after changes instead of polling every Agent. Pricing refreshes skip work already completed and avoid rewriting unchanged costs, reducing unnecessary work during Hub sync.",
          },
          {
            title: "Retain less data after activity stops",
            description:
              "Idle parser state, expired page snapshots, and outdated statistics caches are released. Slow live updates are merged, and failed detail refreshes no longer let inactive session caches keep growing.",
          },
          {
            title: "Keep DeepChat references in replay",
            description:
              "Messages that reference another DeepChat session now include its saved title and session ID as text, so replay preserves that context alongside the original message.",
          },
        ],
      },
      {
        version: "1.4.0",
        date: "2026-10-15",
        title: "A clearer view of usage, projects, and session history",
        summary:
          "CodeSesh 1.4.0 refreshes local AI coding history browsing with a token-focused Dashboard, wide-screen search previews, and more consistent project and session pages.",
        direction:
          "Make usage and recorded activity easier to inspect, with consistent navigation and clear distinctions between recorded data and estimated value.",
        highlights: [
          {
            title: "Understand your usage at a glance",
            description:
              "Compare tokens, API value, and sessions with the previous period. Inspect daily token composition, model and Agent shares, and active hours, with estimates labeled clearly.",
          },
          {
            title: "Find and browse the right session",
            description:
              "Preview search results on wide screens as you move through them with the keyboard. Browse project sessions by day, see child sessions in context, and open tools in place during replay.",
          },
          {
            title: "Learn and navigate with less friction",
            description:
              "Search, projects, bookmarks, and preferences share one sidebar. The redesigned product site adds interactive previews, clearer guides, copyable commands, and a browsable release timeline.",
          },
        ],
      },
      {
        version: "1.3.4",
        date: "2026-10-13",
        title: "More Agents in one history, with clearer usage and costs",
        summary:
          "CodeSesh 1.3.4 brings Qoder, Qoder CN, Gemini CLI, Factory Droid, and oh-my-pi into local AI coding history search. It also fills gaps in session replay and usage, and makes cost estimates reflect more of the recorded request details.",
        direction:
          "Bring history from more coding tools into one place, while keeping recorded activity, estimated costs, and the limits of each source clear.",
        highlights: [
          {
            title: "Search history from 19 Agents",
            description:
              "Find and replay Qoder, Qoder CN, Gemini CLI, Droid, and oh-my-pi sessions alongside your existing history, including tools and subagents. Droid usage is recorded per session; oh-my-pi currently supports the default profile.",
          },
          {
            title: "See more of what happened",
            description:
              "Claude Code workflow subagents and renamed sessions appear correctly. Codex timelines include built-in web search, tool search, and image-generation calls, while OpenCode history stays available during V2 migration.",
          },
          {
            title: "Understand usage and estimated cost",
            description:
              "Antigravity CLI usage and Kimi-Cli subagent usage are included, and identifiable replayed Codex fork usage is no longer counted twice. Estimates account for supported long-context and service tiers, one-hour cache writes, and corrected model prices.",
          },
          {
            title: "Keep history collection reliable",
            description:
              "Damaged text lines no longer fail an entire JSONL source. Idle transcripts stop retaining parser state, and temporary git timeouts no longer trigger unnecessary project-wide rereads. The first refresh after upgrading reparses cached history and may take longer.",
          },
        ],
      },
      {
        version: "1.3.3",
        date: "2026-10-11",
        title: "More reliable sync and more accurate session history",
        summary:
          "CodeSesh 1.3.3 fixes uploads that could block Worker sync, fills gaps in Agent replies and token usage, and aligns Dashboard dates with your requested time zone.",
        direction:
          "Local AI coding history should preserve what happened and what it cost, while making interruptions in multi-machine collection visible and recoverable.",
        highlights: [
          {
            title: "Keep Worker sync moving",
            description:
              "Uploads with nullable fields no longer get stuck on repeated checksum failures. Sessions whose incremental updates cannot be restored are shown as missing until a full copy arrives. Upgrade the Hub before its Workers.",
          },
          {
            title: "Read replies, failures, and usage accurately",
            description:
              "Kimi text replies and usage, OpenCode V1 cache and reasoning tokens, and Claude Code tool failures are read correctly. Codex reasoning tokens are no longer counted twice.",
          },
          {
            title: "Find and inspect the right history",
            description:
              "Search repairs a missing index and preserves parent session references. Agent links work without recent sessions, and deeply nested tool data can be expanded.",
          },
          {
            title: "Keep daily statistics in your time zone",
            description:
              "Dashboard daily totals, sparklines, and comparison periods follow the requested time zone, including when the server runs elsewhere.",
          },
        ],
      },
      {
        version: "1.3.2",
        date: "2026-10-10",
        title: "Fewer repeated scans and clearer Worker diagnostics",
        summary:
          "CodeSesh 1.3.2 avoids re-reading unchanged AI coding sessions when an Agent writes unrelated database data. Worker logs now show when collection pauses, recovers, or fails, making multi-machine sync easier to troubleshoot.",
        direction:
          "Collect local AI coding history with work proportional to actual session changes, and make interruptions traceable.",
        highlights: [
          {
            title: "Skip unchanged database sessions",
            description:
              "Unrelated database writes in DeepChat, Cherry Studio, MiniMax Code, OpenCode, and ZCode no longer cause every session to be parsed again. Changes to OpenCode and ZCode child sessions still update their parent history.",
          },
          {
            title: "Trace Worker interruptions",
            description:
              "Timestamped structured logs record connections, pauses, recovery, and request or scan failures, with Hub error codes to help identify what happened.",
          },
        ],
      },
      {
        version: "1.3.1",
        date: "2026-10-09",
        title: "A smaller cache and lighter live updates",
        summary:
          "CodeSesh 1.3.1 shrinks the local session cache and cuts the work behind live updates, Dashboard statistics, and Hub sync on large AI coding histories. It also fixes file filters across machines and codesesh --json runs while an Agent is still writing.",
        direction:
          "CodeSesh should stay open all day next to working Agents. Its disk, CPU, and network cost should follow what changed, not the size of the whole history.",
        highlights: [
          {
            title: "Use less disk for the same history",
            description:
              "Message data is stored compressed. On a real 11 GB cache, the size dropped below 8 GB. The first start after upgrading converts the existing cache in place, which can take several minutes.",
          },
          {
            title: "Keep active sessions and dashboards responsive",
            description:
              "Active Claude Code and Codex sessions resume parsing where they left off, and Dashboard and project statistics read compact usage summaries. A hidden browser tab holds updates until you come back.",
          },
          {
            title: "Sync Workers with a fraction of the traffic",
            description:
              "Workers send only new messages to the Hub instead of whole sessions, and idle Workers do much less disk and CPU work. Upgrade the Hub before its Workers.",
          },
          {
            title: "Get correct results from filters and JSON output",
            description:
              "File and kind filters in search match only activity from the session's own machine and respond much faster. codesesh --json completes even while an Agent is writing.",
          },
        ],
      },
      {
        version: "1.3.0",
        date: "2026-10-07",
        title: "Faster search on large histories and clearer multi-machine sources",
        summary:
          "CodeSesh 1.3.0 makes session search and live refresh much lighter when local AI coding history grows large. In Hub mode, each Worker now shows its machine and per-Agent activity, and every supported Agent declares what CodeSesh can read from it.",
        direction:
          "Local history should stay fast to search as it grows to many gigabytes, and every source should show where history comes from and what it includes.",
        highlights: [
          {
            title: "Search large histories with less work",
            description:
              "Search indexes each message instead of whole sessions and skips embedded images. Chinese searches use the index, and long active Codex sessions refresh without re-reading the whole file.",
          },
          {
            title: "Keep the local cache smaller",
            description:
              "The session cache and Worker queue reclaim free space on open. The first start after upgrading rebuilds the search index, which can take minutes on very large caches.",
          },
          {
            title: "See which machine each source comes from",
            description:
              "Workers show host name, OS, and per-Agent session counts and last activity. Ignore an expected missing source, and filter projects by source node.",
          },
          {
            title: "Know what each Agent supports",
            description:
              "A capability matrix shows whether each Agent provides usage, recorded cost, tool results, reasoning, and session trees.",
          },
        ],
      },
      {
        version: "1.2.9",
        date: "2026-10-06",
        title: "See collection progress and recover more coding history",
        summary:
          "CodeSesh 1.2.9 shows which local and Worker sources are still collecting or need attention. Archived and compressed Codex sessions stay readable, and partial Antigravity CLI support brings another source of local AI coding history into search and replay.",
        direction:
          "History browsing should explain what has been collected and preserve access as Agents archive or compress their files. New sources should make compatibility limits clear.",
        highlights: [
          {
            title: "Understand collection status on each machine",
            description:
              "See per-Agent discovery, collection progress, completion, missing sources, and errors from the local status panel or Worker details.",
          },
          {
            title: "Read archived and compressed Codex sessions",
            description:
              "Find history stored in archived folders or Zstandard-compressed rollouts. Compression and resume preserve the same session instead of creating duplicates.",
          },
          {
            title: "Browse Antigravity CLI conversations",
            description:
              "Read local SQLite conversations and tool calls with titles and workspace context. Support is partial: IDE history is excluded, tool outcomes and usage are unknown, and message times use the session update time.",
          },
        ],
      },
      {
        version: "1.2.8",
        date: "2026-10-05",
        title: "Reduce Dashboard waits and reconnect after Hub restarts",
        summary:
          "CodeSesh 1.2.8 reduces unnecessary history reads when loading Dashboard activity statistics. Workers resume synchronization sooner after the Hub restarts, keeping collected AI coding history ready to upload.",
        direction:
          "Growing history should remain practical to browse, and routine service restarts should let synchronization resume without unnecessary waits.",
        highlights: [
          {
            title: "Load activity statistics with less work",
            description:
              "Dashboard activity-hour queries read the requested date range through an existing index, avoiding unrelated history and message content while keeping your source and project filters.",
          },
          {
            title: "Resume synchronization after a Hub restart",
            description:
              "Workers no longer wait on stale connections from the previous Hub process or a fixed one-minute retry. Existing pairing, confirmed progress, and queued history are preserved.",
          },
          {
            title: "Locate slow startup and Dashboard steps",
            description:
              "More detailed timing logs distinguish startup stages and Dashboard calculations, helping investigate delays when opening a large local or shared history library.",
          },
        ],
      },
      {
        version: "1.2.7",
        date: "2026-10-04",
        title: "Keep shared history visible and recent activity current",
        summary:
          "CodeSesh 1.2.7 keeps archived and remote Agent sessions visible in the Hub without requiring a local Agent installation. Default date ranges stay current, and a redesigned product site with three-language guides makes local AI coding history easier to explore and set up.",
        direction:
          "History should stay available across machines, recent views should follow the work happening now, and setup instructions should make those workflows practical.",
        highlights: [
          {
            title: "Find Agent history without a local installation",
            description:
              "Hub projects and dashboards include archived and remote Agent sessions even when that Agent is absent from the Hub machine. Explicit Agent filters still apply.",
          },
          {
            title: "Keep recent date ranges moving",
            description:
              "Default 7-, 14-, 30-, and 90-day views follow the current local date, including after the server has been running for days. Ranges with an explicit end date remain fixed.",
          },
          {
            title: "Follow practical guides in three languages",
            description:
              "English, Chinese, and Japanese guides cover installation, session search, LAN access, Hub/Worker setup, background services, and token and cost interpretation.",
          },
          {
            title: "Explore the product before installing",
            description:
              "The redesigned site brings product previews, supported Agents, guides, and installation options into a clearer tour, with light and dark themes and mobile navigation.",
          },
        ],
      },
      {
        version: "1.2.6",
        date: "2026-10-03",
        title: "Catch up on history with clearer rescan progress",
        summary:
          "CodeSesh 1.2.6 reduces idle waits while Workers collect and upload AI coding history. Rescan tasks now explain what triggered them and show available scan counts, making long recovery tasks easier to follow.",
        direction:
          "Multi-machine history should catch up without unnecessary delays and show progress that reflects work already saved and confirmed.",
        highlights: [
          {
            title: "Keep history collection and uploads moving",
            description:
              "Workers continue scanning unfinished history and send the next queued upload as soon as the previous one is confirmed. Failed requests still wait before retrying, and pending content stays saved locally.",
          },
          {
            title: "Understand why a rescan started",
            description:
              "Task details distinguish a manual rescan from Hub recovery or Worker replacement, so an automatic recovery is easier to understand.",
          },
          {
            title: "See scanning and upload confirmation separately",
            description:
              "Available progress shows scanned source items for a pending Agent. Older or offline reports are not presented as current counts, and a task finishes only after its uploads are confirmed.",
          },
        ],
      },
      {
        version: "1.2.5",
        date: "2026-10-03",
        title: "Resume Worker synchronization after interrupted recovery",
        summary:
          "CodeSesh 1.2.5 fixes Workers that stay paused when the Hub changes again during recovery. They can reconnect to the verified Hub and continue uploading queued AI coding history, including when restarting the Worker previously left it stuck.",
        direction:
          "Multi-machine history should recover from interrupted synchronization while preserving work already collected and verifying the destination Hub.",
        highlights: [
          {
            title: "Recover from stale synchronization state",
            description:
              "Workers refresh their recovery state when the Hub changes again, instead of repeatedly retrying an outdated recovery and remaining offline in the Hub.",
          },
          {
            title: "Keep queued history available for upload",
            description:
              "Recovery preserves queued session content even if the source log is no longer available. It also handles a lost recovery acknowledgment followed by another Hub change.",
          },
        ],
      },
      {
        version: "1.2.4",
        date: "2026-10-03",
        title: "Find the right message and read long conversations in stages",
        summary:
          "CodeSesh 1.2.4 finds Chinese terms inside continuous text and opens message search results at the matching message. Long conversations load in pages, source machines are clearer, and browsing and synchronization do less repeated work as local AI coding history grows.",
        direction:
          "Growing history should remain practical to search and read. Load what the reader needs, preserve the complete conversation, and make its source clear.",
        highlights: [
          {
            title: "Search Chinese text and open the matching message",
            description:
              "Find short Chinese terms within longer text and jump from a message result to its first match. Search explains the active scope, time range, and 50-session display limit so you can refine the results.",
          },
          {
            title: "Read long conversations without loading everything first",
            description:
              "Messages load in pages as you approach the bottom. Retry a failed page or choose Load all messages, while keeping your reading position. Markdown copying and receipts still use the complete conversation.",
          },
          {
            title: "Know which machine a session belongs to",
            description:
              "Search results identify the source machine. Session details show its sync status and explain where to run a copied resume command, helping you return to the right environment.",
          },
          {
            title: "Reduce repeated work as history grows",
            description:
              "CodeSesh reuses unchanged messages and list pages, limits statistics reads to the selected sessions, and reduces temporary memory used by Hub/Worker synchronization.",
          },
        ],
      },
      {
        version: "1.2.3",
        date: "2026-10-01",
        title: "Read conversations, code results, and answers more clearly",
        summary:
          "CodeSesh 1.2.3 makes local AI coding history easier to replay with readable tables, Code Mode text and images, and Codex thread excerpts and question answers. Opening an old Codex chat no longer changes its recorded activity time.",
        direction:
          "Session replay should preserve the conversation, tool results, and user decisions, while recent activity should reflect the work recorded by the source.",
        highlights: [
          {
            title: "Review Codex threads and recorded answers",
            description:
              "Read user messages and final replies from thread lookups, expand more turns when needed, and see asynchronous questions alongside the user's recorded answers.",
          },
          {
            title: "Inspect Code Mode output and source",
            description:
              "DeepChat, Codex, and Pi Code Mode calls show text and images in their original order. Expand and copy the source, inspect failures, and review available Pi execution details.",
          },
          {
            title: "Read tables and trust recent activity",
            description:
              "Agent replies render Markdown tables with scrolling contained inside the message. Codex settings and other metadata no longer move old chats into recent activity; the next scan corrects saved timestamps.",
          },
        ],
      },
      {
        version: "1.2.2",
        date: "2026-10-01",
        title: "Load dashboards with less work as history grows",
        summary:
          "CodeSesh 1.2.2 reduces the data read when opening dashboards and bookmarks in large local or Hub archives. More complete loading diagnostics help investigate pages that remain slow.",
        direction:
          "As AI coding history grows, everyday browsing should read only the data it needs, and loading problems should be traceable.",
        highlights: [
          {
            title: "Read less when opening saved history",
            description:
              "Dashboard queries use indexes for session summaries, usage, and activity. Bookmarks load their saved sessions without reading the full archive.",
          },
          {
            title: "Diagnose the complete page load",
            description:
              "Loading logs now cover projects, the dashboard, and bookmarks alongside sessions. Slow query logs show where time is spent, helping diagnose delays on a local server or Hub.",
          },
        ],
      },
      {
        version: "1.2.1",
        date: "2026-09-29",
        title: "Keep Worker uploads moving as session counts change",
        summary:
          "CodeSesh 1.2.1 fixes a Hub/Worker sync failure when a session's message count changes but its replayable conversation stays the same. These updates no longer block queued uploads.",
        direction:
          "Reliable multi-machine history depends on accepting valid session updates while preserving the conversation already collected.",
        highlights: [
          {
            title: "Sync session counts without blocking uploads",
            description:
              "The Hub now accepts count changes in metadata-only updates, including when Codex records new environment context or developer instructions without adding replayable messages.",
          },
          {
            title: "Keep existing conversation content intact",
            description:
              "The Hub saves the updated count without rewriting stored messages or search content, preserving the conversation available for replay and search.",
          },
        ],
      },
      {
        version: "1.2.0",
        date: "2026-09-29",
        title: "Browse AI coding history across your machines",
        summary:
          "CodeSesh 1.2.0 adds an optional self-hosted Hub and Workers. Collect local AI coding history from multiple machines into one searchable Web UI while keeping each source distinct.",
        direction:
          "History should remain searchable as work moves between machines, with explicit control over where sessions are sent and clear visibility into collection problems.",
        highlights: [
          {
            title: "Bring multiple machines into one view",
            description:
              "Pair Workers with your Hub and filter sessions by source. Standalone mode remains available; Workers send session content and metadata to the Hub you choose.",
          },
          {
            title: "See collection problems and request rescans",
            description:
              "Inspect queue status and Agent errors, queue rescans for selected Agents, and review task history. Offline Workers can collect changes for later upload.",
          },
          {
            title: "Replace a Worker without losing its identity",
            description:
              "Guided pairing covers local, LAN, and public HTTPS connections. Replace a Worker while retaining its archived history, bookmarks, aliases, and project groups.",
          },
          {
            title: "Install and manage local data more easily",
            description:
              "New native installation channels include curl, Homebrew, and Scoop. Databases, pricing cache, and logs move into ~/.codesesh/ with a guided migration from older locations.",
          },
        ],
      },
      {
        version: "1.1.1",
        date: "2026-09-27",
        title: "Understand session costs and save the full receipt",
        summary:
          "CodeSesh 1.1.1 adds model and token-category details to session receipts and lets you save the complete receipt as a PNG. Reopening local AI coding history also reads less cached metadata.",
        direction:
          "Session costs should be easy to inspect and save, with estimates and missing details clearly identified. Browsing saved history should only load the data it needs.",
        highlights: [
          {
            title: "See where session usage comes from",
            description:
              "Review usage and available costs by model and provider, including uncached input, output, cache reads, and cache writes. Estimated costs are labeled, and unavailable details remain unspecified.",
          },
          {
            title: "Save the complete receipt",
            description:
              "Export a CodeSesh-branded PNG that includes the entire receipt, even when its details extend beyond the visible drawer.",
          },
          {
            title: "Load less data when reopening history",
            description:
              "Session lists restore from compact display metadata, avoiding a read of pricing details that the list does not need.",
          },
        ],
      },
      {
        version: "1.1.0",
        date: "2026-09-26",
        title: "Run local AI coding history with a native backend",
        summary:
          "CodeSesh 1.1.0 brings a native backend with the Web UI built in. Standalone executables run without Node.js, while background pricing updates let you browse saved sessions without waiting for a price download.",
        direction:
          "Local AI coding history should be straightforward to run, and opening saved work should not depend on a pricing service.",
        highlights: [
          {
            title: "Choose a standalone executable or npm",
            description:
              "Use a native executable on supported macOS, Linux, and Windows systems, or keep launching with npx codesesh. The npm launcher requires Node.js 22 or later.",
          },
          {
            title: "Keep browsing while prices refresh",
            description:
              "Model prices refresh in the background. Updated estimates use cached usage instead of rereading your conversation files.",
          },
          {
            title: "Reuse work when reopening your history",
            description:
              "Cached session metadata, incremental scans, and reduced snapshot decoding work limit what CodeSesh needs to process again at startup.",
          },
        ],
      },
      {
        version: "1.0.12",
        date: "2026-09-24",
        title: "Keep browsing your history after moving to OpenCode V2",
        summary:
          "CodeSesh now supports OpenCode V2 history based on version 2.0.15, while retaining V1 support. Review conversations, reasoning, and tool results, keep fork usage from being counted twice, and refresh cached history when you select a different database.",
        direction:
          "Local AI coding history should remain useful as tools change their storage formats, preserving conversation context and the usage recorded by each source.",
        highlights: [
          {
            title: "Replay OpenCode V2 conversations",
            description:
              "Search and replay saved messages, reasoning, tool results, child sessions, and compaction records. Copy a resume command to continue a session in OpenCode.",
          },
          {
            title: "Usage that respects forks and subtasks",
            description:
              "Session usage and costs follow OpenCode's recorded totals, so copied fork history and child-session usage are not counted again. Explicit zero costs stay zero.",
          },
          {
            title: "History follows your selected database",
            description:
              "Choose a custom OpenCode database and keep saved message changes in sync. Switching database paths refreshes cached sessions even when the selected database is older than the last scan.",
          },
        ],
      },
      {
        version: "1.0.11",
        date: "2026-09-21",
        title: "Exit cleanly while background work is running",
        summary:
          "Pressing Ctrl+C now cancels background refreshes and history backfills without misleading failure messages. CodeSesh keeps the existing session view intact, while real errors continue to be reported.",
        direction:
          "Routine actions should give clear feedback, so messages about local AI coding history point to problems that need attention.",
        highlights: [
          {
            title: "Stop a background refresh without an error stack",
            description:
              "Closing CodeSesh while sessions are being scanned or indexed no longer prints a session refresh failure caused by the shutdown itself.",
          },
          {
            title: "Cancel history backfills with the same clear feedback",
            description:
              "Stopping while older sessions are being loaded follows the same cancellation handling, keeping expected shutdowns out of failure reports.",
          },
        ],
      },
      {
        version: "1.0.10",
        date: "2026-09-21",
        title: "Browse MiniMax Code history alongside your other sessions",
        summary:
          "CodeSesh now brings MiniMax Code CLI 0.4.12 history into your local AI coding history view, with parent and child sessions, reasoning, tool details, and usage. Saved message changes stay in sync, and the product site's mobile hero artwork takes up less vertical space.",
        direction:
          "Adding a local tool should preserve its conversation structure and saved changes, so you can follow the work and return to a session with its context intact.",
        highlights: [
          {
            title: "Follow MiniMax Code sessions and subtasks",
            description:
              "Browse parent and child conversations, review reasoning, tool details, and usage, and copy a resume command to continue a session in MiniMax Code.",
          },
          {
            title: "Keep saved history current",
            description:
              "Automatic refresh picks up new messages, edits, and deletions in MiniMax Code, including writes that directory watchers can miss.",
          },
          {
            title: "More room for content on mobile",
            description:
              "The product site's opening artwork is shorter on mobile screens, leaving more space for the page content.",
          },
        ],
      },
      {
        version: "1.0.9",
        date: "2026-09-19",
        title: "Bring DeepChat and Cherry Studio history into one view",
        summary:
          "CodeSesh now includes DeepChat and Cherry Studio conversations alongside your other local AI coding history. Session layouts are easier to read, small costs remain visible, and Claude Code refreshes remove cached entries from data directories you no longer use.",
        direction:
          "Support for more local tools should preserve each source’s conversation structure and usage records, with clear guidance on what can be found and replayed.",
        highlights: [
          {
            title: "DeepChat conversations alongside your coding sessions",
            description:
              "Browse native and ACP sessions from DeepChat’s current unencrypted local database, replay messages, and review usage as records update.",
          },
          {
            title: "Cherry Studio Agent sessions and assistant chats",
            description:
              "Read Cherry Studio 2.x Agent sessions with their workspaces and follow the selected branch of assistant chats, with usage tied to that branch.",
          },
          {
            title: "Clearer dates, messages, and small costs",
            description:
              "Date separators and layouts that adapt to narrower screens make long conversations easier to follow. Positive costs below one cent are shown as <$0.01 instead of $0.00.",
          },
          {
            title: "Guides to finding your local history",
            description:
              "English, Chinese, and Japanese guides explain where Claude Code and Codex records live, how to search and replay them, and what to check when a session is missing.",
          },
        ],
      },
      {
        version: "1.0.8",
        date: "2026-09-13",
        title: "See how token usage is split across models",
        summary:
          "Overview and project dashboards now show each model’s token total and share for the selected date range, including cache tokens. Navigation gains consistent hover feedback, and the product site updates its celestial visuals and asset loading.",
        direction:
          "Local AI coding history should make usage comparisons easy to read and keep every breakdown tied to the time range you choose.",
        highlights: [
          {
            title: "Model token shares",
            description:
              "Compare model token totals and percentages in overview and project dashboards, with details available by pointer or keyboard.",
          },
          {
            title: "Usage within your selected dates",
            description:
              "Model totals follow the dashboard date range, so activity outside that range no longer enters the comparison.",
          },
          {
            title: "Consistent navigation and lighter loading",
            description:
              "Navigation gains shared hover feedback, agent introduction pages load on demand, and product site assets use caching and homepage artwork preloading.",
          },
        ],
      },
      {
        version: "1.0.7",
        date: "2026-09-08",
        title: "Active hours overview and more resilient live sync",
        summary:
          "The Overview dashboard now features an active hours breakdown to visualize your coding rhythm across the day. Real-time updates recover cleanly from disconnections and transient errors, unavailable sessions remain retryable, and custom session aliases are preserved throughout live streams.",
        direction:
          "A local coding history tool should reveal personal development patterns without friction, and live synchronization must remain rock-solid regardless of connection flickers or heavy background updates.",
        highlights: [
          {
            title: "Active hours by time of day",
            description:
              "See when you collaborate with AI agents throughout the day, grouped by morning, afternoon, and evening periods with intensity cues.",
          },
          {
            title: "Resilient live synchronization",
            description:
              "Reconnection and transient stream failures recover automatically, keeping session lists and dashboard aggregates in sync without manual reloads.",
          },
          {
            title: "Retryable sessions and durable aliases",
            description:
              "Temporarily unavailable session details can be retried directly, and custom session aliases remain intact during concurrent live updates.",
          },
        ],
      },
      {
        version: "1.0.6",
        date: "2026-09-05",
        title: "Localized interface and faster history analytics",
        summary:
          "CodeSesh now speaks English, Simplified Chinese, and Japanese with persistent language preferences. Model pricing updates automatically from models.dev for accurate cost estimates, while full-history analytics and session hierarchy browsing are substantially faster.",
        direction:
          "A local history viewer should feel natural in your primary language and stay instantaneous even after months of heavy agent use.",
        highlights: [
          {
            title: "Native trilingual interface",
            description:
              "Switch seamlessly between English, Simplified Chinese, and Japanese with preferences saved across sessions, while session transcripts and code remain in their original form.",
          },
          {
            title: "Live-updated model pricing",
            description:
              "Automatically caches up-to-date pricing from models.dev before scanning, keeping token cost tracking accurate as model catalogs expand.",
          },
          {
            title: "Faster full-history analytics",
            description:
              "Database-indexed usage queries and streamlined tree traversal deliver snappy dashboard metrics and smoother browsing across large archives.",
          },
        ],
      },
      {
        version: "1.0.5",
        date: "2026-08-31",
        title: "Faster refreshes and more dependable live state",
        summary:
          "Large histories now refresh by updating only changed search documents, while cold session details load in background workers. You can also copy any session as clean Markdown from its action menu.",
        direction:
          "CodeSesh should stay responsive as local histories grow, and its live scan and session state should always be easy to trust.",
        highlights: [
          {
            title: "Copy sessions as Markdown",
            description:
              "Move a complete conversation into documentation, an issue, or another tool without rebuilding its structure by hand.",
          },
          {
            title: "Refresh only what changed",
            description:
              "Incremental scans update changed search documents instead of rebuilding the entire index, reducing work on large archives.",
          },
          {
            title: "Keep interaction responsive",
            description:
              "Cold session details load outside the main thread, and live project and session state stays consistent through reloads.",
          },
        ],
      },
      {
        version: "1.0.4",
        date: "2026-08-24",
        title: "Safer access and steadier large histories",
        summary:
          "This release adds a complete Japanese product site, protects loopback API access, preserves the last known-good scan during failures, and reduces indexing and rendering work across large archives.",
        direction:
          "Local-first privacy includes predictable access controls and durable recovery. Scale should not make either of them harder to understand.",
        highlights: [
          {
            title: "A complete Japanese product site",
            description:
              "Japanese-speaking visitors can now understand CodeSesh, its local data boundary, and its core workflow in their own language.",
          },
          {
            title: "Stronger local access controls",
            description:
              "Loopback API requests are authenticated, and trusted-proxy deployment now requires a safer host and HTTPS configuration.",
          },
          {
            title: "Last known-good state survives failures",
            description:
              "Interrupted scans, unavailable agents, and failed cache migrations no longer replace usable history with partial state.",
          },
        ],
      },
      {
        version: "1.0.3",
        date: "2026-08-16",
        title: "More accurate usage and more resilient recovery",
        summary:
          "Usage, tokens, and cost are now attributed to each message's time. Scan and cache failures remain visible instead of looking like empty history, while repeated parsing, queries, and rendering work has been removed.",
        direction:
          "CodeSesh treats correct history as the foundation. Performance work follows from preserving facts and avoiding work that does not need to happen twice.",
        highlights: [
          {
            title: "Usage follows message time",
            description:
              "Sessions spanning several days no longer assign all tokens and cost to a single day in the dashboard.",
          },
          {
            title: "Failures stay explicit",
            description:
              "Agent, scan, cache, and Web failures no longer silently appear as empty or successfully published state.",
          },
          {
            title: "Less repeated work",
            description:
              "Cached metadata, reused queries, and localized rendering reduce startup, search, and live-update overhead.",
          },
        ],
      },
    ],
  },
} satisfies Record<Locale, ChangelogCopy>;

export function formatReleaseDate(locale: Locale, date: string): string {
  return new Intl.DateTimeFormat(localeConfig[locale].language, {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function createChangelogPageConfig(locale: Locale) {
  const t = changelogCopy[locale];
  const canonicalUrl = new URL(changelogRoutes[locale], siteUrl).toString();
  const webpageId = `${canonicalUrl}#webpage`;
  const blogId = `${canonicalUrl}#updates`;
  const authorId = `${siteUrl}/#author`;
  const organizationId = `${siteUrl}/#organization`;
  const softwareId = `${siteUrl}/#software`;

  return {
    title: t.meta.title,
    description: t.meta.description,
    route: changelogRoutes[locale],
    alternateRoutes: changelogRoutes,
    schema: [
      {
        "@type": "SoftwareApplication",
        "@id": softwareId,
        name: "CodeSesh",
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Windows, macOS, Linux",
        url: new URL(localeConfig[locale].route, siteUrl).toString(),
        codeRepository: "https://github.com/xingkaixin/codesesh",
        isAccessibleForFree: true,
        author: { "@id": authorId },
        creator: { "@id": authorId },
        publisher: { "@id": organizationId },
      },
      {
        "@type": "CollectionPage",
        "@id": webpageId,
        url: canonicalUrl,
        name: t.meta.title,
        description: t.meta.description,
        inLanguage: localeConfig[locale].language,
        isPartOf: { "@id": `${siteUrl}/#website` },
        about: { "@id": softwareId },
        mainEntity: { "@id": blogId },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "CodeSesh",
            item: new URL(localeConfig[locale].route, siteUrl).toString(),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: t.navigation,
            item: canonicalUrl,
          },
        ],
      },
      {
        "@type": "Blog",
        "@id": blogId,
        name: t.meta.title,
        description: t.meta.description,
        url: canonicalUrl,
        inLanguage: localeConfig[locale].language,
        publisher: { "@id": organizationId },
        blogPost: t.releases.map((release) => ({
          "@type": "BlogPosting",
          "@id": `${canonicalUrl}#v${release.version.replaceAll(".", "-")}`,
          headline: `CodeSesh ${release.version}: ${release.title}`,
          description: release.summary,
          datePublished: release.date,
          dateModified: release.date,
          inLanguage: localeConfig[locale].language,
          author: { "@id": organizationId },
          publisher: { "@id": organizationId },
          about: { "@id": softwareId },
          mainEntityOfPage: { "@id": webpageId },
          articleBody: [
            release.summary,
            release.direction,
            ...release.highlights.map((item) => `${item.title}: ${item.description}`),
          ].join("\n\n"),
        })),
      },
    ],
  };
}

export const latestReleaseDate = changelogCopy.en.releases[0]!.date;

export const sitemapEntries = [
  ...locales.map((locale) => ({
    locale,
    route: localeConfig[locale].route,
    alternates: Object.fromEntries(
      locales.map((alternate) => [localeConfig[alternate].language, localeConfig[alternate].route]),
    ),
    priority: locale === "en" ? "1.0" : "0.9",
  })),
  ...locales.map((locale) => ({
    locale,
    route: changelogRoutes[locale],
    alternates: Object.fromEntries(
      locales.map((alternate) => [localeConfig[alternate].language, changelogRoutes[alternate]]),
    ),
    priority: locale === "en" ? "0.8" : "0.7",
  })),
];
