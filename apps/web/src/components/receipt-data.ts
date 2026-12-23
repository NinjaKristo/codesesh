import { getSessionAgentKey, type SessionDetail } from "@codesesh/contract";
import { t } from "../i18n/translate";
import { getSessionDisplayTitle } from "../lib/session-title";

export interface ReceiptUsageRow {
  label: string;
  tokens: number | undefined;
}

export interface ReceiptModel {
  name: string;
  provider: string;
  rows: ReceiptUsageRow[];
}

const categories = ["input", "output", "cache_read", "cache_create"] as const;

function usageRows(): ReceiptUsageRow[] {
  return [t("Uncached input"), t("Output"), t("Cache read"), t("Cache write")].map((label) => ({
    label,
    tokens: undefined,
  }));
}

export function createReceiptPayload(session: SessionDetail) {
  const groups = new Map<string, SessionDetail["messages"]>();
  for (const message of session.messages) {
    if (
      !message.model &&
      !Object.values(message.tokens ?? {}).some((tokens) => tokens != null && tokens > 0)
    )
      continue;
    const key = JSON.stringify([message.model ?? "", message.provider ?? ""]);
    const messages = groups.get(key) ?? [];
    messages.push(message);
    groups.set(key, messages);
  }
  const models: ReceiptModel[] = [];
  for (const messages of groups.values()) {
    const first = messages[0]!;
    const usage = messages.filter((message) => message.tokens);
    const rows = usageRows();
    for (const [index, category] of categories.entries()) {
      let tokens = 0;
      let hasTokens = false;
      for (const message of usage) {
        if (message.tokens) {
          hasTokens = true;
          const value = message.tokens;
          tokens +=
            category === "input"
              ? Math.max(
                  0,
                  (value.input ?? 0) - (value.cache_read ?? 0) - (value.cache_create ?? 0),
                )
              : category === "output"
                ? (value.output ?? 0) + (value.reasoning ?? 0)
                : (value[category] ?? 0);
        }
      }
      rows[index]!.tokens =
        hasTokens && usage.every((message) => message.tokens != null) ? tokens : undefined;
    }
    models.push({
      name: first.model || t("Unknown model"),
      provider: first.provider || "",
      rows,
    });
  }
  for (const name of Object.keys(session.model_usage ?? {})) {
    if (!models.some((model) => model.name === name)) {
      models.push({ name, provider: "", rows: usageRows() });
    }
  }
  const stats = session.stats;
  const rows = usageRows();
  const totals = [
    Math.max(
      0,
      stats.total_input_tokens -
        (stats.total_cache_read_tokens ?? 0) -
        (stats.total_cache_create_tokens ?? 0),
    ),
    stats.total_output_tokens,
    stats.total_cache_read_tokens ??
      (models.length > 0 && models.every((model) => model.rows[2]?.tokens === 0) ? 0 : undefined),
    stats.total_cache_create_tokens ??
      (models.length > 0 && models.every((model) => model.rows[3]?.tokens === 0) ? 0 : undefined),
  ];
  for (const [index, row] of rows.entries()) {
    row.tokens = totals[index];
  }
  return {
    id: session.reference.sessionId,
    title: getSessionDisplayTitle(session) || t("Untitled session"),
    agent: getSessionAgentKey(session),
    updatedAt: session.time_updated ?? session.time_created,
    items: [
      {
        label: t("User messages"),
        count: session.messages.filter((message) => message.role === "user").length,
      },
      {
        label: t("Agent Responses"),
        count: session.messages.filter((message) => message.role === "assistant").length,
      },
      {
        label: t("Tool calls"),
        count: session.messages.reduce(
          (sum, message) => sum + message.parts.filter((part) => part.type === "tool").length,
          0,
        ),
      },
    ],
    models,
    rows,
    totalTokens: stats.total_tokens ?? stats.total_input_tokens + stats.total_output_tokens,
  };
}

export type ReceiptPayload = ReturnType<typeof createReceiptPayload>;

export function receiptHeight(payload: ReceiptPayload) {
  return 470 + payload.models.length * 152;
}
