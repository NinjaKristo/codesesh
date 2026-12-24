import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SecondBrain } from "./SecondBrain";
import { referencePath } from "./BrainParts";

const reference = {
  conversationId: 7,
  source: "chatgpt",
  agent: "",
  externalId: "g1",
  title: "Garden pump",
  updatedAt: 1000,
} as const;
const status = {
  totals: {
    claude: 0,
    chatgpt: 1,
    sessions: 3,
    sessionsByAgent: [
      { agent: "Claude Code", sessions: 2 },
      { agent: "Codex", sessions: 1 },
    ],
    chunks: 10,
    vectors: 5,
  },
  progress: {
    importing: null,
    imported: 0,
    readingSessions: false,
    sessionError: null,
    importError: null,
    vectorError: "Ollama is not running.",
  },
  clients: { claude: true, chatgpt: false },
};
let posts: { path: string; body: Record<string, unknown> }[] = [];
let askFails = false;

beforeEach(() => {
  posts = [];
  askFails = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init?: RequestInit) => {
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      if (body) posts.push({ path, body });
      const reply = (data: unknown, code = 200) =>
        new Response(JSON.stringify(data), { status: code });
      if (path.endsWith("/status")) return reply(status);
      if (path.endsWith("/exports"))
        return reply({
          exports: [{ path: "C:\\d\\a.zip", name: "a.zip", bytes: 5e6, modifiedAt: 1 }],
        });
      if (path.endsWith("/conversations/7"))
        return reply({
          conversation: { id: 7, title: "Garden pump" },
          messages: [{ role: "user", createdAt: 1, text: "How big?" }],
        });
      if (path.includes("/conversations?")) return reply({ conversations: [], nextOffset: null });
      if (path.endsWith("/search"))
        return reply({ hits: [{ ...reference, chunkId: 1, text: "20 litres" }], byMeaning: true });
      if (path.endsWith("/ask"))
        return askFails
          ? reply({ error: "Usage limit reached" }, 400)
          : reply({ conversationId: 9, answer: "Try a bigger pump", sources: [reference] });
      return reply({ started: true }, 202);
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(path = "/second-brain") {
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <MemoryRouter initialEntries={[path]}>
        <SecondBrain />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("shows what is stored, and that word search still works without Ollama", async () => {
  open();
  const totals = within(await screen.findByTestId("brain-totals")).getAllByRole("listitem");
  expect(totals.map((item) => item.textContent)).toEqual([
    "Coding sessions on this PC: 3 (Claude Code 2, Codex 1)",
    "ChatGPT website chats: 1",
    "Claude website chats: none imported yet. Add them in the Claude tab below.",
  ]);
  expect(screen.getByText(/Ollama is not running\. Word search still works/)).toBeTruthy();
});

it("asks Claude, lists the excerpts sent and continues the same chat", async () => {
  open();
  const box = await screen.findByRole("textbox", { name: "Your question for Claude" });
  fireEvent.change(box, { target: { value: "Which pump?" } });
  fireEvent.keyDown(box, { key: "Enter" });
  expect(await screen.findByText("Try a bigger pump")).toBeTruthy();
  expect(screen.getByText("1 excerpts were sent with this question")).toBeTruthy();
  fireEvent.change(box, { target: { value: "Why?" } });
  fireEvent.keyDown(box, { key: "Enter" });
  await waitFor(() => expect(posts).toHaveLength(2));
  expect(posts[0]?.body).toMatchObject({
    client: "claude",
    sources: ["claude", "chatgpt", "sessions"],
  });
  expect(posts[1]?.body).toMatchObject({ conversationId: 9, question: "Why?" });
});

it("gives the question back when it could not be answered", async () => {
  askFails = true;
  open();
  const box = await screen.findByRole("textbox", { name: "Your question for Claude" });
  fireEvent.change(box, { target: { value: "Which pump?" } });
  fireEvent.keyDown(box, { key: "Enter" });
  expect(await screen.findByText("Usage limit reached")).toBeTruthy();
  expect((box as HTMLTextAreaElement).value).toBe("Which pump?");
});

it("switches tabs, imports a found export and searches one source", async () => {
  open();
  fireEvent.click(await screen.findByRole("tab", { name: "ChatGPT" }));
  expect(await screen.findByText(/Codex is not installed/)).toBeTruthy();
  const row = (await screen.findByText("a.zip")).closest("li")!;
  fireEvent.click(within(row).getByRole("button", { name: "Import" }));
  await waitFor(() => expect(posts[0]?.body).toEqual({ path: "C:\\d\\a.zip" }));
  fireEvent.change(screen.getByRole("combobox", { name: "Search in" }), {
    target: { value: "chatgpt" },
  });
  const search = screen.getByRole("searchbox");
  fireEvent.change(search, { target: { value: "water" } });
  fireEvent.submit(search);
  expect((await screen.findByRole("link", { name: /Garden pump/ })).getAttribute("href")).toBe(
    "/second-brain?tab=chatgpt&chat=7",
  );
  expect(posts.at(-1)?.body).toEqual({ query: "water", sources: ["chatgpt"] });
});

it("opens a saved chat and links sessions to their own reader", async () => {
  open("/second-brain?tab=chatgpt&chat=7");
  expect(await screen.findByText("How big?")).toBeTruthy();
  const session = { ...reference, source: "sessions", agent: "codex" } as const;
  expect(referencePath(session)).toBe("/codex/g1");
  expect(referencePath({ ...session, externalId: "node\ng1" })).toBe("/nodes/node/codex/g1");
});
