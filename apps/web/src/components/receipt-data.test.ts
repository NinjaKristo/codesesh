import { describe, expect, it } from "vitest";
import type { SessionDetail } from "@codesesh/contract";
import { createReceiptPayload } from "./receipt-data";

function session(): SessionDetail {
  return {
    reference: { agentName: "codex", sessionId: "receipt" },
    title: "Receipt",
    directory: "/repo",
    time_created: 1,
    stats: {
      message_count: 3,
      total_input_tokens: 1500,
      total_output_tokens: 250,
      total_cache_read_tokens: 400,
      total_cache_create_tokens: 100,
      total_cost: 0.012,
      cost_source: "estimated",
    },
    messages: [
      { id: "u", role: "user", time_created: 1, parts: [{ type: "text", text: "Hello" }] },
      {
        id: "a",
        role: "assistant",
        time_created: 2,
        model: "model-a",
        provider: "provider-a",
        tokens: { input: 1000, output: 100, reasoning: 50, cache_read: 400, cache_create: 100 },
        parts: [{ type: "tool", tool: "read", state: { status: "completed", input: {} } }],
      },
      {
        id: "b",
        role: "assistant",
        time_created: 3,
        model: "model-b",
        provider: "provider-b",
        tokens: { input: 500, output: 100 },
        parts: [],
      },
    ],
  };
}

describe("session receipt", () => {
  it.each([{ tokens: { cache_read: 10 } }, { tokens: { reasoning: 10 } }])(
    "retains unknown models with actual usage: %j",
    (usage) => {
      const value = session();
      Object.assign(value.messages[0]!, usage);
      const result = createReceiptPayload(value);
      expect(result.models).toHaveLength(3);
      expect(result.models[0]?.rows.some((row) => (row.tokens ?? 0) > 0)).toBe(true);
    },
  );

  it("separates models, cached input and output while counting each token once", () => {
    const result = createReceiptPayload(session());
    expect(result.items.map((item) => item.count)).toEqual([1, 2, 1]);
    expect(result.models.map((model) => model.name)).toEqual(["model-a", "model-b"]);
    expect(result.models[0]?.rows.map((row) => row.tokens)).toEqual([500, 150, 400, 100]);
    expect(result.rows.map((row) => row.tokens)).toEqual([1000, 250, 400, 100]);
    expect(result.totalTokens).toBe(1750);
  });

  it("keeps the same model apart when the provider differs", () => {
    const value = session();
    value.messages[2]!.model = "model-a";
    expect(createReceiptPayload(value).models.map((model) => model.provider)).toEqual([
      "provider-a",
      "provider-b",
    ]);
  });

  it("preserves unallocated session usage and models with no message-level usage", () => {
    const value = session();
    value.model_usage = { "model-c": 90 };
    value.stats.total_tokens = 1840;
    const result = createReceiptPayload(value);
    expect(result.models[2]?.rows.every((row) => row.tokens === undefined)).toBe(true);
    expect(result.totalTokens).toBe(1840);
  });
});
