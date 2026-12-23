import type { Locale } from "./landing";

interface SectionCopy {
  tour: {
    activity: string;
    ranges: [string, string, string];
    sessionsUnit: string;
    rollup: string;
    expand: string;
    userBadge: string;
    prompt: string;
    firstReply: string;
    replayReply: string;
    finalReply: string;
  };
  local: {
    boundary: string;
    chain: [string, string][];
    cloud: string;
    cloudNote: string;
    worker: string;
  };
  hub: {
    title: [string, string];
    body: string;
    points: [string, string][];
    connected: string;
    collecting: string;
    offline: string;
    queued: string;
    hubRole: string;
    hubFoot: string;
    guide: string;
  };
}

export const sections = {
  en: {
    tour: {
      activity: "Daily activity",
      ranges: ["7d", "30d", "All"],
      sessionsUnit: "sessions",
      rollup: "rolled up by hierarchy",
      expand: "Show subagent session",
      userBadge: "User",
      prompt: "The refresh endpoint sometimes returns 401 twice in a row. Find out why.",
      firstReply:
        "Two requests can start a refresh at the same time. Checking the middleware first.",
      replayReply:
        "Two requests can start a refresh at the same time. Checking the middleware first, then when the token is written back.",
      finalReply:
        "Refresh is now single-flight. Concurrent requests share one promise, and the auth tests pass.",
    },
    local: {
      boundary: "Your machine",
      chain: [
        ["Agent logs", "~/.claude · ~/.codex · …"],
        ["CodeSesh scan", "Rust · incremental"],
        ["SQLite index", "messages · FTS · cost"],
        ["Web UI", "localhost:4521"],
      ],
      cloud: "Cloud upload",
      cloudNote: "never in standalone mode",
      worker:
        "Optional Workers send sessions to a Hub you host yourself. Attachments and source files are never transferred.",
    },
    hub: {
      title: ["Many machines.", "One history."],
      body: "Run a Hub where you browse, and pair a Worker on each computer you code on. Workers collect locally and upload to your self-hosted Hub. The Hub handles search, cost estimates, and the Web UI.",
      points: [
        [
          "Pair once",
          "A one-time token, valid for 10 minutes, becomes a revocable per-node credential. The Hub stores only its digest.",
        ],
        [
          "Keeps working offline",
          "When the Hub is unreachable, Workers keep collecting, queue uploads on disk, and catch up after reconnecting.",
        ],
        [
          "See every source",
          "The source-node panel shows collection progress and errors, starts rescans, and replaces Workers. Background services run on macOS, Linux, and Windows.",
        ],
      ],
      connected: "Connected",
      collecting: "Collecting",
      offline: "Offline",
      queued: "{count} queued",
      hubRole: "Query-only Web UI. Collects nothing itself.",
      hubFoot: "Search, stats, and cost across machines",
      guide: "Collect history from multiple computers",
    },
  },
} satisfies Record<Locale, SectionCopy>;
