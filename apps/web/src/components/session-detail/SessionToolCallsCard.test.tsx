import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Message, SessionDetail as Detail, SessionToolCall } from "@codesesh/contract";
import { createAgentCatalog } from "../../lib/agents";
import { SessionDetail } from "../SessionDetail";

const bash = (command: string) => ({
  type: "tool" as const,
  tool: "Bash",
  state: { status: "completed" as const, input: { command }, output: `output of ${command}` },
});
const messages: Message[] = [
  { id: "m0", role: "user", time_created: 1, parts: [{ type: "text", text: "Start" }] },
  { id: "m1", role: "assistant", time_created: 2, parts: [bash("ls one"), bash("ls two")] },
  { id: "m2", role: "assistant", time_created: 3, parts: [bash("ls three")] },
];
const calls: SessionToolCall[] = [
  {
    messageIndex: 1,
    partIndex: 0,
    tool: "Bash",
    status: "completed",
    input: { command: "ls one" },
  },
  {
    messageIndex: 1,
    partIndex: 1,
    tool: "Bash",
    status: "completed",
    input: { command: "ls two" },
  },
  { messageIndex: 2, partIndex: 0, tool: "Read", status: "error", input: { file_path: "a.txt" } },
];
const session = (loaded: number): Detail => ({
  reference: { agentName: "claudecode", sessionId: "s" },
  title: "S",
  directory: "/repo",
  time_created: 1,
  stats: { message_count: 3, total_input_tokens: 0, total_output_tokens: 0, total_cost: 0 },
  messages: messages.slice(0, loaded),
  message_total: 3,
});
const catalog = createAgentCatalog([]);
const list = () => screen.getByRole("list", { name: "Tool calls" });
const rows = () => within(list()).getAllByRole("button");
let scrolled: string[] = [];

beforeEach(() => {
  localStorage.clear();
  scrolled = [];
  vi.spyOn(HTMLElement.prototype, "scrollIntoView").mockImplementation(function (
    this: HTMLElement,
  ) {
    scrolled.push(this.id);
  });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("lists and filters every call, including unloaded ones", () => {
  render(<SessionDetail session={session(2)} agentCatalog={catalog} toolCalls={calls} />);
  expect(rows()).toHaveLength(3);
  expect(within(list()).getByText("Failed")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Find a tool call"), { target: { value: "LS TWO" } });
  expect(rows()).toHaveLength(1);
  fireEvent.change(screen.getByLabelText("Find a tool call"), { target: { value: "" } });
  fireEvent.change(screen.getByLabelText("Tool"), { target: { value: "Read" } });
  expect(rows()).toHaveLength(1);
});

it("jumps to the exact call and opens it", async () => {
  render(<SessionDetail session={session(3)} agentCatalog={catalog} toolCalls={calls} />);
  fireEvent.click(rows()[1]!);
  await waitFor(() => expect(scrolled).toHaveLength(1));
  const target = document.getElementById(scrolled[0]!)!;
  expect(within(target).getByRole("button", { expanded: true })).toBeTruthy();
  expect(target.textContent).toContain("ls two");
});

it("loads messages up to a call that is not on the page yet", async () => {
  const loadMore = vi.fn();
  const paging = { loading: false, failed: false, loadMore };
  const props = { agentCatalog: catalog, toolCalls: calls };
  const { rerender } = render(
    <SessionDetail {...props} session={session(2)} messagePaging={paging} />,
  );
  fireEvent.click(rows()[2]!);
  await waitFor(() => expect(loadMore).toHaveBeenCalled());
  expect(within(list()).getByText("Opening…")).toBeTruthy();
  rerender(<SessionDetail {...props} session={session(3)} />);
  await waitFor(() => expect(scrolled).toHaveLength(1));
  expect(document.getElementById(scrolled[0]!)!.textContent).toContain("ls three");
});

it("saves TOOLCALL.md and says where, or why it couldn't", async () => {
  const saved = { path: "C:\\repo\\TOOLCALL.md", questions: 1, calls: 3, hidden: 2 };
  const replies = [
    new Response(JSON.stringify(saved)),
    new Response(JSON.stringify({ error: "This session's folder no longer exists: C:\\repo" }), {
      status: 400,
    }),
  ];
  const fetchMock = vi.fn(async (_path: string, _init?: RequestInit) => replies.shift()!);
  vi.stubGlobal("fetch", fetchMock);
  render(<SessionDetail session={session(3)} agentCatalog={catalog} toolCalls={calls} />);
  const button = screen.getByRole("button", { name: "Save TOOLCALL.md" });
  fireEvent.click(button);
  expect(
    await screen.findByText(/Saved 1 questions and 3 tool calls to C:\\repo\\TOOLCALL.md/),
  ).toBeTruthy();
  expect(fetchMock.mock.calls[0]![0]).toBe("/api/sessions/claudecode/s/toolcall-file");
  fireEvent.click(button);
  expect((await screen.findByRole("alert")).textContent).toContain("no longer exists");
});
