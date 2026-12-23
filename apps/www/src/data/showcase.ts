import type { Locale } from "./landing";

const en = {
  titles: {
    refresh: "Fix refresh endpoint returning 401 twice",
    middleware: "Explore auth middleware",
    authTests: "Add auth concurrency tests",
    authRefactor: "Refactor auth middleware",
    loginCopy: "Login page error messages",
    vite: "Upgrade Vite and build config",
    apiDocs: "Document API error codes",
    retry: "Retry strategy after token expiry",
  },
  hero: {
    searchSessions: "Search sessions",
    nav: ["Overview", "All projects", "Search"],
    recentProjects: "Recent projects",
    sessions: "Sessions",
    nodesOnline: "Source nodes 3/3 online",
    manage: "Manage",
    hint: "Search titles, messages, tool output, and file paths",
    meta: [
      "web-app · Claude Code · 2 days ago",
      "api-gateway · Codex · 5 days ago",
      "web-app · Cursor · last week",
    ],
    hits: ["Message", "Tool output", "File path"],
    snippet:
      "…two requests can start a [[refresh]] at once, and the second returns [[401]] with a stale token…",
    toast: "New session indexed",
    toastMeta: "Codex · web-app · just now",
    preview: "Session preview",
    open: "Open session",
    agent: "Agent",
    success: "Success",
    scanning: "Scanning local data for {count} agents",
    indexed: "Indexed 1,284 sessions · watching for changes",
  },
  tour: {
    rangeTitles: ["Last 7 days", "Last 30 days", "All time"],
    agentsProjects: "{agents} agents · {projects} projects",
    compare: "vs previous {days} days",
    perDay: "{value}/day",
    cacheHit: "{value} cache hits",
    messagesPerSession: "{messages} messages · {perSession}/session",
    all: "All",
    kpis: ["Tokens", "API value", "Sessions"],
    estimate: "Est.",
    composition: "Token mix",
    tokenTypes: ["Input", "Output", "Cache write", "Cache read"],
    daily: "Daily tokens",
    months: ["Nov", "Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct"],
    allAgents: "All agents",
    projectStats: [
      ["Sessions", "+ 3 subagent sessions"],
      ["Messages", "40.5/session"],
      ["Tokens", "96% cache hits"],
      ["Cost", "Rolled up by hierarchy"],
    ],
    timeline: "Timeline",
    timelineMeta: "12 sessions · 3 subagent sessions · 38.2M tokens",
    collapse: "Collapse",
    expandAll: "Expand all",
    subSessions: "Subagent sessions",
    columns: ["Time", "Session", "Tags", "Subagents", "Cost"],
    groups: ["Today · 3 sessions · 2 subagent sessions", "Yesterday · 2 sessions"],
    withSubs: "incl. subagents",
    rowMeta: "{agent} · {messages} messages · {tokens} tokens",
    subAgent: "{agent} subagent",
    tags: {
      fix: "Fix",
      test: "Test",
      refactor: "Refactor",
      feature: "Feature",
      docs: "Docs",
      build: "Build",
    },
    resume: "Copy resume command",
    replayEyebrow: "Session · CLAUDE CODE · Local source",
    updated: "Updated 2 days ago",
    usage: ["Input 18.2K", "Output 1.4K", "Cache read 412K", "Est. cost $0.42"],
    contentFilters: "Content filters",
    sample: "Sample",
    fileTracking: "File tracking",
    files: "2 files",
    modified: "Edited · 1",
    read: "Read · 1",
  },
  features: {
    live: "A local session changed and was indexed incrementally",
    tokens: "6.1M tokens",
    liveCount: "+1 session",
    alias: "Alias: 401 fix",
    fileHits: "3 sessions edited this file",
    edited: "Edited",
    keys: "Previous / next",
    cost: "Recorded $4.12 · Est. $4.20",
  },
  hub: {
    host: "LAN · port 4521",
    online: "Source nodes 2/3 online",
    synced: "Synced just now · 642 sessions",
    catchUp: "uploads after reconnecting",
  },
  agents: {
    partial: "Partial",
  },
};

export const showcase = {
  en,
} satisfies Record<Locale, typeof en>;

export function fill(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}

export function marked(text: string) {
  return text.split(/\[\[(.+?)\]\]/).map((part, index) => ({ part, mark: index % 2 === 1 }));
}

export function splitTitle(title: string): string | [string, string] {
  const match = title.match(/^(.+?[,.])\s*(.+)$/u);
  return match ? [match[1]!, match[2]!] : title;
}
