import type { Locale } from "./landing";

export const experience = {
  en: {
    start: "Get CodeSesh",
    tour: "Explore the product",
    tourTitle: "The whole story. In one place.",
    tabs: ["Overview", "Projects", "Replay"],
    localTitle: ["Your history.", "On your machine."],
    localBody:
      "Your sessions and search index stay on your computer by default. No account. No session telemetry.",
    localLink: "Read about your data",
    agentsTitle: "Different agents. Same workspace.",
    agentsCount: "supported agents",
    agentsList: "Supported agents",
    installTitle: ["Keep the context.", "Start here."],
    installBody: "One command opens your local coding history.",
    skip: "Skip to content",
    menu: "Menu",
  },
} satisfies Record<Locale, Record<string, string | string[]>>;
