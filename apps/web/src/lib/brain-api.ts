import type { RemoteAccess } from "./remote-access";

export type BrainClient = "claude" | "chatgpt";

export type BrainSource = BrainClient | "sessions";

export type BrainListSource = BrainClient | `ask-${BrainClient}`;

export interface BrainStatus {
  totals: {
    claude: number;
    chatgpt: number;
    sessions: number;
    sessionsByAgent: { agent: string; sessions: number }[];
    chunks: number;
    vectors: number;
  };
  progress: {
    importing: string | null;
    imported: number;
    readingSessions: boolean;
    sessionError: string | null;
    importError: string | null;
    vectorError: string | null;
  };
  clients: Record<BrainClient, boolean>;
}

export interface BrainExport {
  path: string;
  name: string;
  bytes: number;
  modifiedAt: number;
}

export interface BrainConversation {
  id: number;
  source: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messageCount: number;
}

export interface BrainReference {
  conversationId: number;
  source: BrainSource;
  agent: string;
  externalId: string;
  title: string;
  updatedAt: number;
}

export interface BrainHit extends BrainReference {
  chunkId: number;
  text: string;
}

export interface BrainMessage {
  role: string;
  createdAt: number;
  text: string;
  sources?: BrainReference[];
}

export interface BrainChat {
  conversation: BrainConversation;
  messages: BrainMessage[];
}

/** Talks to the local server about the second brain. Failures carry the server's own words. */
export function createBrainApi(access: RemoteAccess) {
  async function call<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
    const response = await fetch(
      `/api/brain/${path}`,
      access.authorize(
        body === undefined
          ? { signal }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
              signal,
            },
      ),
    );
    const data = (await response.json().catch(() => ({}))) as T & { error?: string };
    if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status})`);
    return data;
  }

  return {
    status: (signal?: AbortSignal) => call<BrainStatus>("status", undefined, signal),
    exports: (signal?: AbortSignal) =>
      call<{ exports: BrainExport[] }>("exports", undefined, signal),
    importExport: (path: string) => call<{ started: boolean }>("import", { path }),
    conversations: (source: BrainListSource, offset: number, signal?: AbortSignal) =>
      call<{ conversations: BrainConversation[]; nextOffset: number | null }>(
        `conversations?source=${source}&offset=${offset}`,
        undefined,
        signal,
      ),
    conversation: (id: number, signal?: AbortSignal) =>
      call<BrainChat>(`conversations/${id}`, undefined, signal),
    search: (query: string, sources: BrainSource[], signal?: AbortSignal) =>
      call<{ hits: BrainHit[]; byMeaning: boolean }>("search", { query, sources }, signal),
    ask: (
      request: {
        client: BrainClient;
        question: string;
        conversationId?: number;
        sources: BrainSource[];
      },
      signal?: AbortSignal,
    ) =>
      call<{ conversationId: number; answer: string; sources: BrainReference[] }>(
        "ask",
        request,
        signal,
      ),
  };
}
