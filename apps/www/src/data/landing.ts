import { AGENT_CATALOG } from "@codesesh/contract";

export const locales = ["en"] as const;

export type Locale = (typeof locales)[number];

export type HeadingCopy = string | string[];

export type IconName =
  | "bar-chart-3"
  | "bookmark"
  | "database"
  | "eye"
  | "file"
  | "keyboard"
  | "list-tree"
  | "play"
  | "search"
  | "shield"
  | "tags"
  | "terminal"
  | "timer";

export interface ProductScene {
  title: string;
  description: string;
}

export interface FeatureItem {
  icon: IconName;
  title: string;
  description: string;
}

export interface FeatureGroup {
  title: string;
  items: FeatureItem[];
}

export interface FAQItem {
  question: string;
  answer: string;
  link?: { href: string; label: string };
}

interface LandingCopy {
  meta: {
    title: string;
    description: string;
  };
  header: {
    tour: string;
    capabilities: string;
    hub: string;
    agents: string;
    changelog: string;
    faq: string;
    github: string;
    themeLabel: string;
    themeLight: string;
    themeDark: string;
    themeSystem: string;
    themeSwitchTo: string;
    soundLabel: string;
    soundOn: string;
    soundOff: string;
    soundSwitchTo: string;
  };
  hero: {
    eyebrow: string;
    title: HeadingCopy;
    body: string;
    command: string;
    endpoint: string;
    copied: string;
    copyFailed: string;
    copyCommand: string;
    previewCta: string;
    trustNote: string;
    otherInstalls: string;
    moreAgents: string;
  };
  tour: {
    sampleLabel: string;
    range: string;
    overview: string;
    projects: string;
    replay: string;
    filters: string;
    visibleStatus: string;
    userMessages: string;
    agentResponses: string;
    toolCalls: string;
  };
  scenes: ProductScene[];
  features: {
    title: HeadingCopy;
    groups: FeatureGroup[];
  };
  faq: {
    title: HeadingCopy;
    items: FAQItem[];
  };
  cta: {
    github: string;
  };
  footer: {
    note: string;
    productHeading: string;
    guidesHeading: string;
    openSourceHeading: string;
    guideStart: string;
    guideHistory: string;
    guideClaude: string;
    guideCodex: string;
    guideCursor: string;
    guideOpenCode: string;
    guideGemini: string;
    guideLan: string;
    guideTailscale: string;
    guideMultiMachine: string;
    guideUsage: string;
    guideBackground: string;
    changelog: string;
    docs: string;
    issues: string;
    blog: string;
    blogUrl: string;
    agentDump: string;
  };
}

export const landingUpdated = "2026-12-17";

export const siteUrl = "https://codesesh.xingkaixin.me";

interface LocaleConfig {
  route: string;
  language: string;
  ogLocale: string;
  primaryNavigationLabel: string;
  siteControlsLabel: string;
  footerNavigationLabel: string;
}

export const localeConfig = {
  en: {
    route: "/",
    language: "en",
    ogLocale: "en_US",
    primaryNavigationLabel: "Primary navigation",
    siteControlsLabel: "Site controls",
    footerNavigationLabel: "Footer navigation",
  },
} satisfies Record<Locale, LocaleConfig>;

const agentDisplayNames = AGENT_CATALOG.map(({ displayName }) => displayName);
const agentCount = agentDisplayNames.length;
const agentNamesEn = `${agentDisplayNames.slice(0, -1).join(", ")}, and ${agentDisplayNames.at(-1)}`;

export const agents = AGENT_CATALOG.map((entry) => ({
  name: entry.displayName,
  icon: entry.icon,
  iconColored: "iconColored" in entry && entry.iconColored,
  partial: entry.support.tier === "partial",
}));

export const copy = {
  en: {
    meta: {
      title: "CodeSesh — Local Session Viewer: Claude Code, Codex & Cursor",
      description: `Search, replay, and track token costs for Claude Code, Codex, Cursor, and ${agentCount - 3} local AI coding agents. Open-source local Web UI, no account.`,
    },
    header: {
      tour: "Tour",
      capabilities: "Capabilities",
      hub: "Multi-machine",
      agents: "Agents",
      changelog: "Changelog",
      faq: "FAQ",
      github: "GitHub",
      themeLabel: "Theme",
      themeLight: "Light",
      themeDark: "Dark",
      themeSystem: "System",
      themeSwitchTo: ". Switch to {next}.",
      soundLabel: "Sound",
      soundOn: "On",
      soundOff: "Off",
      soundSwitchTo: ". Turn {next}.",
    },
    hero: {
      eyebrow: `Local / Zero config / ${agentCount} agents`,
      title: ["Search & replay every", "local AI coding session"],
      body: `Automatically discover local history from Claude Code, Codex, Cursor, and ${agentCount - 3} other agents. Browse messages, tool calls, file changes, and costs by project.`,
      command: "npx codesesh",
      endpoint: "http://localhost:4521",
      copied: "Copied",
      copyFailed: "Copy failed. Copy the command manually.",
      copyCommand: "Copy command",
      previewCta: "Explore live preview",
      trustNote: "MIT open source · 100% local & read-only · No Node?",
      otherInstalls: "brew / curl / Scoop",
      moreAgents: "+{count} agents",
    },
    tour: {
      sampleLabel: "Sample data",
      range: "Sample data time range",
      overview: "Overview demo interface",
      projects: "Project tree demo interface",
      replay: "Session replay demo interface",
      filters: "Toggle message types on or off",
      visibleStatus: "Showing {count} messages",
      userMessages: "User",
      agentResponses: "Agent responses",
      toolCalls: "Tools",
    },
    scenes: [
      {
        title: "Open it and see where the week went",
        description:
          "Sessions, messages, tokens, cost, and recent activity come from one local index. Change the time window and the overview recomputes.",
      },
      {
        title: "Sessions go back where they belong",
        description:
          "Group history by repository and project, keep subagent sessions under their parent, and aggregate messages, tokens, and cost by hierarchy.",
      },
      {
        title: "Replay the complete path of a task",
        description:
          "Read messages, tool calls, and file changes in sequence, then use type filters and file tracking to find the context that matters.",
      },
    ],
    features: {
      title: ["Discover, organize, recover, replay.", "History becomes useful after all four."],
      groups: [
        {
          title: "Discover",
          items: [
            {
              icon: "play",
              title: "Zero configuration",
              description: "Run one command and scan supported agent sessions on your filesystem.",
            },
            {
              icon: "eye",
              title: "Unified timeline",
              description: `Browse histories from ${agentCount} AI coding agents in one interface.`,
            },
            {
              icon: "timer",
              title: "Live refresh",
              description: "Add local session changes to the index without restarting the UI.",
            },
          ],
        },
        {
          title: "Organize",
          items: [
            {
              icon: "list-tree",
              title: "Project and session tree",
              description: "Group by repository and keep subagent sessions under their parent.",
            },
            {
              icon: "tags",
              title: "Smart tags",
              description: "Label fixes, refactors, features, tests, docs, planning, and more.",
            },
            {
              icon: "bookmark",
              title: "Session aliases",
              description:
                "Give key sessions memorable names that persist in search and bookmarks.",
            },
          ],
        },
        {
          title: "Recover",
          items: [
            {
              icon: "search",
              title: "Structured global search",
              description:
                "Search titles, messages, tool output, and paths, then filter the results.",
            },
            {
              icon: "file",
              title: "File activity index",
              description: "Start with a file and find sessions that read or changed it.",
            },
            {
              icon: "keyboard",
              title: "Keyboard navigation",
              description: "Switch views, focus search, and move through groups from the keyboard.",
            },
          ],
        },
        {
          title: "Replay",
          items: [
            {
              icon: "terminal",
              title: "Full conversation replay",
              description: "Keep messages, tool calls, and reasoning steps in sequence.",
            },
            {
              icon: "bar-chart-3",
              title: "Cost and token visibility",
              description: "Compare tokens, cache hits, recorded cost, and model estimates.",
            },
            {
              icon: "database",
              title: "Local SQLite index",
              description:
                "Use one local database for fast restore, search, and schema migrations.",
            },
          ],
        },
      ],
    },
    faq: {
      title: "Frequently asked questions",
      items: [
        {
          question: "What is CodeSesh?",
          answer: `CodeSesh is a local developer tool for discovering, aggregating, searching, and replaying AI coding session history. It turns local records from ${agentNamesEn} into a project-aware engineering memory layer.`,
        },
        {
          question: "Does CodeSesh upload local AI session data?",
          answer:
            "In default standalone mode, session data stays on your computer in a local SQLite index. Optional Workers send session content and metadata, including paths, usage, and costs, to your configured self-hosted Hub. Attachments and source files are not transferred. No account is required, and no session telemetry is collected.",
        },
        {
          question: "How do I install and start CodeSesh?",
          answer:
            "Run npx codesesh in a terminal. CodeSesh scans supported local AI coding sessions and opens its Web UI at http://localhost:4521. If the default port is busy, it tries the next available port. The npm launcher requires Node.js 22 or later. The standalone native executable does not require Node.",
          link: { href: "/guides/session-history/", label: "Session history guide" },
        },
        {
          question: "Why is a session missing?",
          answer:
            "CodeSesh opens with sessions active in the last 7 days and keeps scanning older history in the background. Switch the time range in the UI to 30 days, 90 days, All, or a custom range to see older sessions. Until the first scan finishes, older records may be incomplete. If a session is still missing, check the agent filter, source files, and custom data directories. CodeSesh cannot recover deleted source records.",
          link: {
            href: "/guides/session-history/#troubleshooting",
            label: "Troubleshoot missing sessions",
          },
        },
        {
          question: "How does CodeSesh stay responsive with a large history?",
          answer:
            "The first scan persists backfill progress and can resume after interruption. Later starts restore from the local SQLite cache, while file watchers incrementally update changed sessions. Long conversation timelines use viewport virtualization instead of rendering every message at once.",
        },
      ],
    },
    cta: {
      github: "GitHub",
    },
    footer: {
      note: "MIT licensed. Session data and SQLite indexes stay on your machine.",
      productHeading: "Product",
      guidesHeading: "Guides",
      openSourceHeading: "Open source",
      guideStart: "Getting started",
      guideHistory: "Session history",
      guideClaude: "Claude Code history",
      guideCodex: "Codex history",
      guideCursor: "Cursor history",
      guideOpenCode: "OpenCode history",
      guideGemini: "Gemini CLI history",
      guideLan: "LAN access",
      guideTailscale: "Tailscale access",
      guideMultiMachine: "Multi-machine sync",
      guideUsage: "Usage and costs",
      guideBackground: "Background services",
      changelog: "Changelog",
      docs: "Docs",
      issues: "Issues",
      blog: "XingKaiXin's Blog",
      blogUrl: "https://xingkaixin.me/en/",
      agentDump: "Agent Dump",
    },
  },
} satisfies Record<Locale, LandingCopy>;
