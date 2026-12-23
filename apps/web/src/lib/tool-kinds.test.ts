import { describe, expect, it } from "vitest";
import { toolKind } from "./tool-kinds";

describe("toolKind", () => {
  it.each([
    [
      "shell",
      [
        "Bash",
        "powershell",
        "shell_command",
        "run_terminal_command",
        "write_stdin",
        "exec",
        "read_background_output",
      ],
    ],
    ["read", ["Read", "read_file", "view_file", "view_image"]],
    ["edit", ["edit", "write", "patch", "replace", "search_replace", "write_file", "apply_patch"]],
    ["search", ["grep", "glob", "grep_search", "list_dir", "list_directory"]],
    ["web", ["websearch", "web_fetch", "google_web_search", "search_web", "web.run", "web__run"]],
    ["agent", ["task", "subagent", "invoke_agent", "collaboration.send_message"]],
    [
      "mcp",
      [
        "mcp__claude-in-chrome__navigate",
        "mcp_mcp_docker_edit_block",
        "github.fetch_commit",
        "node_repl.js",
        "read_mcp_resource",
      ],
    ],
    [
      "other",
      [
        "todo_write",
        "update_plan",
        "tool_search",
        "clock.sleep",
        "create_goal",
        "askuserquestion",
        "taskstop",
      ],
    ],
  ])("groups %s tools whatever the agent calls them", (kind, names) => {
    expect(names.map((name) => [name, toolKind(name)])).toEqual(names.map((name) => [name, kind]));
  });
});
