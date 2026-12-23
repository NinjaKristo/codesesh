/**
 * Agents name the same action differently (`Bash`, `shell`, `run_terminal_cmd`), so tool names
 * are grouped into kinds to make agents comparable.
 */
export const TOOL_KINDS = [
  { id: "shell", label: "Shell", color: "var(--chart-1)" },
  { id: "read", label: "Read", color: "var(--chart-2)" },
  { id: "edit", label: "Edit", color: "var(--brand)" },
  { id: "search", label: "Search", color: "var(--chart-3)" },
  { id: "web", label: "Web", color: "var(--chart-4)" },
  { id: "agent", label: "Sub-agents", color: "var(--console-text)" },
  { id: "mcp", label: "MCP", color: "var(--chart-7)" },
  { id: "other", label: "Other", color: "var(--console-border-strong)" },
] as const;

export type ToolKind = (typeof TOOL_KINDS)[number]["id"];

/** First match wins, so the narrower rules come first. */
const KIND_RULES: readonly (readonly [ToolKind, RegExp])[] = [
  ["mcp", /^mcp[_.:-]|mcp_resource/],
  ["agent", /^(collaboration|multi_agent\w*)[._]|agent|^task$|^delegate/],
  ["web", /web|browser|(^|_)(url|http|fetch)(_|$)/],
  // `server.tool` and `server__tool` name an MCP server; `clock` is built into Codex.
  ["other", /^clock[._]|tool_?search|plan|todo|goal|topic|skill|ask_?user|user_input/],
  ["mcp", /^[\w-]+?(\.|__)\w/],
  ["shell", /shell|bash|command|terminal|exec|stdin|process|background|^eval$|^run/],
  ["edit", /edit|write|patch|replace|(^|_)(create|delete)(_|$)/],
  ["search", /search|grep|glob|find|(^|_)(ls|list)(_|$)/],
  ["read", /read|view|(^|_)(cat|open)(_|$)/],
];

export function toolKind(name: string): ToolKind {
  const lower = name.toLowerCase();
  return KIND_RULES.find(([, rule]) => rule.test(lower))?.[0] ?? "other";
}
