import type { AgentPreviewKey } from "../components/GuidePreview.astro";
import { localeConfig, locales, siteUrl, type FAQItem, type Locale } from "./landing";

interface GuideLocaleCopy {
  title: string;
  description: string;
  faq?: FAQItem[];
}

interface GuideQuickAnswer {
  storagePath: string;
  nativeCommand?: string;
  nativeNote?: Record<Locale, string>;
  searchCommand: string;
}

interface Guide {
  slug: string;
  category: "start" | "connect" | "understand";
  published: string;
  updated: string;
  quickCommand?: string;
  quickAnswer?: GuideQuickAnswer;
  previewAgent?: AgentPreviewKey;
  copy: Record<Locale, GuideLocaleCopy>;
}

export const guides: Guide[] = [
  {
    slug: "getting-started",
    category: "start",
    published: "2026-10-03",
    updated: "2026-11-24",
    copy: {
      en: {
        title: "Install CodeSesh and browse AI coding sessions",
        description:
          "Install CodeSesh on macOS, Linux, or Windows. Choose npm or a standalone binary, open local Claude Code and Codex history, and select a time range.",
      },
    },
  },
  {
    slug: "session-history",
    category: "start",
    published: "2026-10-03",
    updated: "2026-12-17",
    quickCommand: "npx codesesh --days 0",
    copy: {
      en: {
        title: "AI Coding Agent Session History: Paths & Unified Search",
        description:
          "Compare where Claude Code, Codex, Cursor, OpenCode, and Gemini CLI store local session history, and search across all tools with CodeSesh.",
        faq: [
          {
            question: "How do I find a past conversation when I forgot which agent I used?",
            answer:
              "Run npx codesesh --days 0 to index supported local agents into one searchable Web UI. You can search prompts, tool output, and touched file paths across all repositories and tools, or open a dedicated guide for Claude Code, Codex, Cursor, OpenCode, or Gemini CLI.",
          },
          {
            question: "Why does npx codesesh only show recent conversations at first?",
            answer:
              "By default, CodeSesh opens with sessions active in the last 7 local calendar days while older history scans in the background. Run npx codesesh --days 0 or switch the time range in the UI to view all indexed history.",
          },
          {
            question: "Can CodeSesh recover deleted AI coding sessions?",
            answer:
              "No. CodeSesh is a read-only viewer and local search index. It keeps already-indexed records if a source disappears temporarily, but it cannot recover transcripts deleted before they were scanned.",
          },
        ],
      },
    },
  },
  {
    slug: "claude-code-session-history",
    category: "start",
    published: "2026-11-22",
    updated: "2026-12-17",
    quickCommand: "npx codesesh --agent claudecode --days 0",
    quickAnswer: {
      storagePath: "~/.claude/projects/",
      nativeCommand: "claude --resume",
      searchCommand: "npx codesesh --agent claudecode --days 0",
    },
    previewAgent: "claude-code",
    copy: {
      en: {
        title: "Claude Code Session History: Storage, Resume & Search",
        description:
          "Find where Claude Code stores conversations (~/.claude/projects/ and history.jsonl), list or resume previous sessions, and search history locally.",
        faq: [
          {
            question: "Where is Claude Code history stored on disk?",
            answer:
              "Claude Code stores full session transcripts as JSONL files under ~/.claude/projects/<encoded-project-path>/<session-id>.jsonl, with subagent runs in nested subagents/ directories. Prompt input history is stored separately in ~/.claude/history.jsonl. If CLAUDE_CONFIG_DIR is set, Claude Code uses that directory instead of ~/.claude.",
          },
          {
            question: "How do I open a previous session in Claude Code?",
            answer:
              "Run claude --continue (or claude -c) in the same project directory to reopen the latest conversation, or run claude --resume to pick from past sessions interactively. If you know the session ID, run claude --resume <session-id>, or use /resume inside an active Claude Code session.",
          },
          {
            question: "What is the difference between history.jsonl and projects/*.jsonl?",
            answer:
              "~/.claude/history.jsonl only records your prompt inputs and metadata for terminal history recall. The full conversation—assistant replies, tool calls, tool output, reasoning, and token usage—lives in ~/.claude/projects/<project>/<session-id>.jsonl.",
          },
          {
            question: "Why are my old or archived Claude Code sessions missing?",
            answer:
              "Claude Code automatically deletes local session transcripts after its configured cleanupPeriodDays retention window (30 days by default in ~/.claude/settings.json). Sessions can also appear missing if you ran Claude Code from a different directory or with a different CLAUDE_CONFIG_DIR.",
          },
        ],
      },
    },
  },
  {
    slug: "codex-session-history",
    category: "start",
    published: "2026-11-22",
    updated: "2026-12-17",
    quickCommand: "npx codesesh --agent codex --days 0",
    quickAnswer: {
      storagePath: "~/.codex/sessions/",
      nativeCommand: "codex resume",
      searchCommand: "npx codesesh --agent codex --days 0",
    },
    previewAgent: "codex",
    copy: {
      en: {
        title: "Codex CLI History: Find, List & Resume Past Sessions",
        description:
          "Locate ~/.codex/sessions/ and archived_sessions, list or resume past threads with codex resume, and search Codex CLI history across repos locally.",
        faq: [
          {
            question: "Where does Codex store session history files?",
            answer:
              "Codex saves active session transcripts as rollout-*.jsonl inside date-nested directories under ~/.codex/sessions/YYYY/MM/DD/, keeps thread titles in ~/.codex/session_index.jsonl, and moves archived threads to ~/.codex/archived_sessions/. Setting CODEX_HOME changes ~/.codex to that root.",
          },
          {
            question: "How do I list or resume a previous Codex session from the CLI?",
            answer:
              "Run codex resume to open the interactive session picker, codex resume --last to jump back into your most recent session, or codex resume <session-id> when you already have the thread ID.",
          },
          {
            question: "Does CodeSesh read ~/.codex/archived_sessions/?",
            answer:
              "Yes. CodeSesh scans both ~/.codex/sessions/ and ~/.codex/archived_sessions/ (or under $CODEX_HOME if set) by default, including compressed rollout-*.jsonl.zst archives, while preserving session identity across archiving and compression.",
          },
          {
            question: "How do I search Codex history across multiple repositories?",
            answer:
              "Run npx codesesh --agent codex --days 0. CodeSesh indexes every local Codex rollout-*.jsonl file into SQLite so you can search prompts, assistant replies, shell output, and touched file paths across all repositories and copy worktree-aware codex resume commands.",
          },
        ],
      },
    },
  },
  {
    slug: "cursor-session-history",
    category: "start",
    published: "2026-11-27",
    updated: "2026-12-17",
    quickCommand: "npx codesesh --agent cursor --days 0",
    quickAnswer: {
      storagePath: "globalStorage/state.vscdb",
      nativeNote: {
        en: "Agents sidebar → Archived filter",
      },
      searchCommand: "npx codesesh --agent cursor --days 0",
    },
    previewAgent: "cursor",
    copy: {
      en: {
        title: "Cursor Chat History: Find Archived Chats & state.vscdb",
        description:
          "Find archived Cursor Composer chats and globalStorage/state.vscdb on macOS, Linux, and Windows, and search past Cursor sessions locally.",
        faq: [
          {
            question: "Where does Cursor store chat and Composer history?",
            answer:
              "Cursor stores local chat and Composer sessions inside globalStorage/state.vscdb under ~/Library/Application Support/Cursor/User on macOS, ~/.config/Cursor/User on Linux, and %APPDATA%\\Cursor\\User on Windows. Export CURSOR_DATA_PATH if you use a custom data directory.",
          },
          {
            question: "Where can I find archived chats in Cursor?",
            answer:
              "Archived chats are hidden from the default active sidebar list in Cursor, so enable the Archived filter in the Agents sidebar (or open the archive icon in versions that show it) to view them inside the editor. CodeSesh indexes and searches records stored in globalStorage/state.vscdb across workspaces via npx codesesh --agent cursor --days 0; if Cursor writes JSONL agent transcripts under ~/.cursor/projects/<project>/agent-transcripts/, you can also inspect those files directly on disk.",
          },
          {
            question: "How do I search Cursor chat history across projects?",
            answer:
              "Run npx codesesh --agent cursor --days 0. CodeSesh reads Cursor's state.vscdb in read-only mode, parses Composer conversations and tool calls, and lets you search prompts, replies, tool outputs, and file paths across all workspaces in a local Web UI.",
          },
          {
            question: "Does CodeSesh modify Cursor's state.vscdb database?",
            answer:
              "No. CodeSesh opens globalStorage/state.vscdb strictly in read-only mode and writes its search index to a separate local SQLite database. Your Cursor editor data is never altered.",
          },
          {
            question: "Can I view Cursor history together with Claude Code and Codex?",
            answer:
              "Yes. Run npx codesesh --days 0 without the --agent flag to index Cursor alongside Claude Code, Codex, OpenCode, Gemini CLI, and all other supported local agents in one project-aware timeline.",
          },
        ],
      },
    },
  },
  {
    slug: "opencode-session-history",
    category: "start",
    published: "2026-11-27",
    updated: "2026-12-17",
    quickCommand: "npx codesesh --agent opencode --days 0",
    quickAnswer: {
      storagePath: "~/.local/share/opencode/opencode.db",
      nativeCommand: "opencode session list",
      searchCommand: "npx codesesh --agent opencode --days 0",
    },
    previewAgent: "opencode",
    copy: {
      en: {
        title: "OpenCode Session History: List, Find & Resume Chats",
        description:
          "Find where OpenCode stores chat history (opencode.db), list and reopen past sessions with opencode session list and opencode -s, or search locally.",
        faq: [
          {
            question: "Where does OpenCode store local session history?",
            answer:
              "OpenCode stores sessions, messages, tool calls, reasoning, and recorded costs in an SQLite database at ~/.local/share/opencode/opencode.db (or $XDG_DATA_HOME/opencode/opencode.db). Set OPENCODE_DB to point to a custom database file.",
          },
          {
            question: "How do I resume a previous OpenCode session from the CLI?",
            answer:
              "Run opencode -s <session-id> in your terminal. CodeSesh lets you search past OpenCode conversations across repositories and copy the exact worktree-aware opencode -s command from the session detail view.",
          },
          {
            question: "Does CodeSesh support both OpenCode V1 and V2 databases?",
            answer:
              "Yes. CodeSesh reads OpenCode V1 (session), V2 (session_v2 and session_message), and databases mid-way through V1-to-V2 migration in read-only mode.",
          },
          {
            question: "Can CodeSesh show OpenCode token usage and recorded costs?",
            answer:
              "Yes. OpenCode records token totals and cost metadata in opencode.db, which CodeSesh surfaces by project, model, and date alongside full conversation replay.",
          },
        ],
      },
    },
  },
  {
    slug: "gemini-cli-session-history",
    category: "start",
    published: "2026-11-27",
    updated: "2026-12-17",
    quickCommand: "npx codesesh --agent gemini-cli --days 0",
    quickAnswer: {
      storagePath: "~/.gemini/tmp/",
      nativeCommand: "gemini --resume",
      searchCommand: "npx codesesh --agent gemini-cli --days 0",
    },
    previewAgent: "gemini-cli",
    copy: {
      en: {
        title: "Gemini CLI session history: storage, resume & viewer",
        description:
          "Find where Gemini CLI stores chat logs under ~/.gemini/tmp/, reopen past sessions with gemini --resume, and search Gemini CLI transcripts across projects with CodeSesh.",
        faq: [
          {
            question: "Where does Gemini CLI store local chat history?",
            answer:
              "Gemini CLI stores local chat transcripts as JSON and JSONL files under ~/.gemini/tmp/<project-hash>/chats/. If GEMINI_CLI_HOME is set, both Gemini CLI and CodeSesh read from $GEMINI_CLI_HOME/.gemini/tmp/ instead.",
          },
          {
            question: "How do I reopen a previous Gemini CLI session?",
            answer:
              "Run gemini --resume inside the project directory, or pass a specific ID with gemini --resume <session-id>. CodeSesh lets you copy the exact resume command from any indexed Gemini CLI session.",
          },
          {
            question: "Why are folders under ~/.gemini/tmp/ named with hashes?",
            answer:
              "Gemini CLI groups chat files by a project hash instead of the repository name. CodeSesh parses each transcript's project metadata so you can browse and search by readable repository names.",
          },
          {
            question: "How do I search Gemini CLI history across all repositories?",
            answer:
              "Run npx codesesh --agent gemini-cli --days 0. CodeSesh indexes every transcript under ~/.gemini/tmp/*/chats/ into a local SQLite database so you can search prompts, tool calls, reasoning, and touched file paths.",
          },
        ],
      },
    },
  },
  {
    slug: "lan-access",
    category: "connect",
    published: "2026-10-03",
    updated: "2026-12-01",
    copy: {
      en: {
        title: "Access CodeSesh from another device on your LAN",
        description:
          "Open the CodeSesh Hub from localhost and another computer on your LAN. Configure the listening address, access token, fixed port, and firewall checks.",
      },
    },
  },
  {
    slug: "tailscale-access",
    category: "connect",
    published: "2026-12-01",
    updated: "2026-12-01",
    copy: {
      en: {
        title: "Access CodeSesh Hub over Tailscale and MagicDNS",
        description:
          "Open a CodeSesh Hub from other devices on your tailnet. Choose between explicit multi-host MagicDNS binding or a tailscale serve HTTPS reverse proxy.",
        faq: [
          {
            question: "Should I bind multiple --host addresses or use tailscale serve?",
            answer:
              "Use comma-separated --host values if you want existing local (127.0.0.1) and LAN Workers to keep working unchanged alongside MagicDNS access. Use tailscale serve with --trust-proxy if you want automatic HTTPS, no port in the URL, and zero LAN exposure.",
          },
          {
            question: "Can a remote Worker connect to a Hub over Tailscale HTTP?",
            answer:
              "Yes. Workers accept HTTP for Tailscale IPv4 addresses in 100.64.0.0/10 and Tailscale IPv6 ULA addresses, as well as loopback and RFC 1918 LAN addresses. If your Hub uses --trust-proxy with tailscale serve, point both local and remote Workers to the HTTPS MagicDNS URL instead.",
          },
          {
            question: "Why does Tailscale access still require an access_token?",
            answer:
              "CodeSesh enables token authentication by default whenever --remote-access is set, regardless of network transport, and each Hub restart generates a new token (copy the current Console link from codesesh hub status). If your Hub is only reachable inside your private tailnet, you can pass --no-auth with --remote-access to disable browser token checks.",
          },
        ],
      },
    },
  },
  {
    slug: "multi-machine-sync",
    category: "connect",
    published: "2026-10-03",
    updated: "2026-10-03",
    copy: {
      en: {
        title: "Collect AI coding history from multiple computers",
        description:
          "Use a CodeSesh Hub and paired Workers to browse AI coding sessions from several computers. Connect a local Worker, pair a remote node, and check sync status.",
      },
    },
  },
  {
    slug: "background-services",
    category: "connect",
    published: "2026-10-03",
    updated: "2026-10-03",
    copy: {
      en: {
        title: "Run CodeSesh Hub and Worker in the background",
        description:
          "Keep CodeSesh running after closing the terminal. Start, stop, inspect, and upgrade Hub and Worker background services, and locate startup and application logs.",
      },
    },
  },
  {
    slug: "usage-and-costs",
    category: "understand",
    published: "2026-10-03",
    updated: "2026-11-27",
    quickCommand: "npx codesesh --days 0",
    copy: {
      en: {
        title: "Track AI coding token usage and costs locally",
        description:
          "Review Claude Code, Codex, and multi-agent token usage by project, model, and date in CodeSesh. Understand recorded versus estimated cost, cache tokens, and provider bill differences.",
      },
    },
  },
];

export const agentGuideSlugs: Partial<Record<string, string>> = {
  "Claude Code": "claude-code-session-history",
  Codex: "codex-session-history",
  Cursor: "cursor-session-history",
  OpenCode: "opencode-session-history",
  "Gemini CLI": "gemini-cli-session-history",
};

export const guideCopy = {
  en: {
    title: "CodeSesh usage guides",
    label: "Guides",
    description:
      "Practical guides to browsing local AI coding history, connecting your computers, and understanding usage with CodeSesh.",
    home: "Home",
    updated: "Updated",
    contents: "On this page",
    faq: "Frequently asked questions",
    related: "Related guides",
    all: "Browse all guides",
    start: "Start locally",
    connect: "Connect your devices",
    understand: "Understand usage",
    by: "By CodeSesh",
    terminal: "Terminal",
    copyFailed: "Copy failed",
    count: "{count} guides",
    countOne: "{count} guide",
    startHere: "Start here",
    startBody: "One command starts CodeSesh and finds supported agent history on this computer.",
    startComment: "Opens the web UI at http://localhost:4521",
    readStart: "Read the getting started guide",
    categories: "Guide categories",
    breadcrumb: "Breadcrumb",
    read: "Read",
    ctaTitle: "Browse your local history in one Web UI",
    ctaBody:
      "MIT open source and read-only on your machine. Search conversations, tool calls, file changes, and token costs with one command.",
    ctaPreview: "Explore live preview",
    quickLabel: "Quick reference",
    quickPath: "Storage",
    quickNative: "Native",
    quickSearch: "Search all repos",
    quickOtherInstalls: "No Node? brew / curl / Scoop",
    copyShort: "Copy",
  },
} satisfies Record<Locale, Record<string, string>>;

export const guideCategories = [
  { key: "start", icon: "terminal" },
  { key: "connect", icon: "network" },
  { key: "understand", icon: "bar-chart-3" },
] as const;

export function guideCount(locale: Locale, count: number) {
  const t = guideCopy[locale];
  return (count === 1 ? t.countOne : t.count).replace("{count}", String(count));
}

export function guideRoutes(slug = ""): Record<Locale, string> {
  return {
    en: `/guides/${slug ? `${slug}/` : ""}`,
  };
}

export function guidePageConfig(locale: Locale, guide?: Guide) {
  const t = guideCopy[locale];
  const content = guide?.copy[locale];
  const title = content?.title ?? t.title;
  const description = content?.description ?? t.description;
  const faqItems = content?.faq ?? [];
  const routes = guideRoutes(guide?.slug);
  const url = new URL(routes[locale], siteUrl).toString();
  const indexUrl = new URL(guideRoutes()[locale], siteUrl).toString();
  const breadcrumbs = [
    { name: t.home, item: new URL(localeConfig[locale].route, siteUrl).toString() },
    { name: t.label, item: indexUrl },
    ...(guide ? [{ name: title, item: url }] : []),
  ];
  const mainEntity = guide
    ? faqItems.length > 0
      ? [{ "@id": `${url}#article` }, { "@id": `${url}#faq` }]
      : { "@id": `${url}#article` }
    : { "@id": `${url}#guides` };

  return {
    title: guide ? `${title} | CodeSesh` : t.title,
    description,
    route: routes[locale],
    alternateRoutes: routes,
    ogType: guide ? "article" : "website",
    schema: [
      {
        "@type": guide ? "WebPage" : "CollectionPage",
        "@id": `${url}#webpage`,
        url,
        name: title,
        description,
        inLanguage: localeConfig[locale].language,
        isPartOf: { "@id": `${siteUrl}/#website` },
        breadcrumb: { "@id": `${url}#breadcrumb` },
        primaryImageOfPage: { "@id": `${siteUrl}/#primaryimage` },
        mainEntity,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: breadcrumbs.map((entry, i) => ({
          "@type": "ListItem",
          position: i + 1,
          ...entry,
        })),
      },
      ...(guide
        ? [
            {
              "@type": "Article",
              "@id": `${url}#article`,
              headline: title,
              description,
              image: { "@id": `${siteUrl}/#primaryimage` },
              inLanguage: localeConfig[locale].language,
              datePublished: guide.published,
              dateModified: guide.updated,
              author: { "@id": `${siteUrl}/#author` },
              publisher: { "@id": `${siteUrl}/#organization` },
              mainEntityOfPage: { "@id": `${url}#webpage` },
              url,
            },
            ...(faqItems.length > 0
              ? [
                  {
                    "@type": "FAQPage",
                    "@id": `${url}#faq`,
                    isPartOf: { "@id": `${url}#webpage` },
                    mainEntity: faqItems.map((item) => ({
                      "@type": "Question",
                      name: item.question,
                      acceptedAnswer: {
                        "@type": "Answer",
                        text: item.answer,
                      },
                    })),
                  },
                ]
              : []),
          ]
        : [
            {
              "@type": "ItemList",
              "@id": `${url}#guides`,
              itemListElement: guides.map((entry, i) => ({
                "@type": "ListItem",
                position: i + 1,
                name: entry.copy[locale].title,
                url: new URL(guideRoutes(entry.slug)[locale], siteUrl).toString(),
              })),
            },
          ]),
    ],
  };
}

const latestGuideUpdated = guides.reduce(
  (latest, guide) => (guide.updated > latest ? guide.updated : latest),
  "2026-10-03",
);

export const guideSitemapEntries = [undefined, ...guides].flatMap((guide) =>
  locales.map((locale) => ({
    route: guideRoutes(guide?.slug)[locale],
    alternates: Object.fromEntries(
      locales.map((key) => [localeConfig[key].language, guideRoutes(guide?.slug)[key]]),
    ),
    priority: "0.8",
    lastmod: guide?.updated ?? latestGuideUpdated,
  })),
);
