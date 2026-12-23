import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { t } from "../../i18n/translate";
import { brainApi } from "../../lib/api";
import type { BrainClient, BrainMessage } from "../../lib/brain-api";
import { CollapsibleCard } from "../ui/collapsible-card";
import {
  BUTTON_GHOST_CLASS,
  BUTTON_OUTLINE_CLASS,
  BUTTON_PRIMARY_CLASS,
} from "../ui/dialog-styles";
import { LoaderCircle } from "../ui/icons";
import { NativeSelect } from "../ui/native-select";
import { ChatMessages, Problem, ScopeSelect, scopeSources, type Scope } from "./BrainParts";

const PLANS: Record<BrainClient, { name: string; plan: string; program: string }> = {
  claude: { name: "Claude", plan: "Claude Pro", program: "Claude Code" },
  chatgpt: { name: "ChatGPT", plan: "ChatGPT Plus", program: "Codex" },
};

export function AskCard({ client, installed }: { client: BrainClient; installed: boolean }) {
  const { name, plan, program } = PLANS[client];
  const queryClient = useQueryClient();
  const [chatId, setChatId] = useState<number>();
  const [messages, setMessages] = useState<BrainMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [scope, setScope] = useState<Scope>("all");
  const [problem, setProblem] = useState<string>();
  const [asking, setAsking] = useState(false);
  const request = useRef<AbortController>(undefined);
  useEffect(() => () => request.current?.abort(), []);

  const past = useQuery({
    queryKey: ["brain", "chats", `ask-${client}`],
    queryFn: ({ signal }) => brainApi.conversations(`ask-${client}`, 0, signal),
  });

  const openChat = async (id: number | undefined) => {
    setProblem(undefined);
    setChatId(id);
    setMessages([]);
    if (id === undefined) return;
    try {
      const chat = await brainApi.conversation(id);
      setMessages(chat.messages);
    } catch (error) {
      setChatId(undefined);
      setProblem((error as Error).message);
    }
  };

  const ask = async (event?: FormEvent) => {
    event?.preventDefault();
    const text = question.trim();
    if (!text || asking) return;
    const controller = new AbortController();
    request.current = controller;
    const before = messages;
    setMessages([...before, { role: "user", createdAt: Date.now(), text }]);
    setQuestion("");
    setProblem(undefined);
    setAsking(true);
    try {
      const answer = await brainApi.ask(
        { client, question: text, conversationId: chatId, sources: scopeSources(scope) },
        controller.signal,
      );
      setChatId(answer.conversationId);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          createdAt: Date.now(),
          text: answer.answer,
          sources: answer.sources,
        },
      ]);
      void queryClient.invalidateQueries({ queryKey: ["brain", "chats", `ask-${client}`] });
    } catch (error) {
      if (request.current !== controller) return;
      setMessages(before);
      setQuestion(text);
      if (!controller.signal.aborted) setProblem((error as Error).message);
    } finally {
      setAsking(false);
    }
  };

  return (
    <CollapsibleCard
      id="brain.ask"
      title={t("Ask {0}", [name])}
      meta={
        <span className="text-xs text-[var(--console-muted)]">{t("Uses your {0}", [plan])}</span>
      }
      bodyClassName="flex flex-col gap-4 p-[18px]"
    >
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label={t("Past questions")}
          value={chatId ?? ""}
          disabled={asking}
          onChange={(event) =>
            void openChat(event.target.value ? Number(event.target.value) : undefined)
          }
          className="h-8 rounded-lg py-0 text-xs"
        >
          <option value="">{t("New chat")}</option>
          {past.data?.conversations.map((chat) => (
            <option key={chat.id} value={chat.id}>
              {chat.title}
            </option>
          ))}
        </NativeSelect>
        {messages.length > 0 ? (
          <button
            type="button"
            disabled={asking}
            onClick={() => void openChat(undefined)}
            className={BUTTON_GHOST_CLASS}
          >
            {t("New chat")}
          </button>
        ) : null}
      </div>
      {messages.length > 0 ? <ChatMessages messages={messages} /> : null}
      {asking ? (
        <p role="status" className="flex items-center gap-2 text-xs text-[var(--console-muted)]">
          <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
          {t("{0} is reading your excerpts and thinking...", [name])}
        </p>
      ) : null}
      {problem ? <Problem>{problem}</Problem> : null}
      {installed ? (
        <form onSubmit={(event) => void ask(event)} className="flex flex-col gap-2">
          <textarea
            aria-label={t("Your question for {0}", [name])}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                void ask(event);
              }
            }}
            rows={3}
            placeholder={t("Bounce an idea off everything you have saved")}
            className="w-full resize-y rounded-lg border border-[var(--console-border-strong)] bg-[var(--console-surface)] px-3 py-2 text-sm text-[var(--console-text)] outline-none focus:border-[var(--brand)] focus:ring-3 focus:ring-[var(--brand)]/15"
          />
          <div className="flex flex-wrap items-center gap-2">
            <ScopeSelect
              value={scope}
              onChange={setScope}
              label={t("What {0} may draw on", [name])}
            />
            <span className="min-w-0 flex-1 basis-48 text-[11px] text-[var(--console-muted)]">
              {t(
                "Sends this chat and up to 12 matching excerpts to {0}. Known key formats are hidden first.",
                [name],
              )}
            </span>
            {asking ? (
              <button
                type="button"
                onClick={() => request.current?.abort()}
                className={BUTTON_OUTLINE_CLASS}
              >
                {t("Stop")}
              </button>
            ) : (
              <button type="submit" disabled={!question.trim()} className={BUTTON_PRIMARY_CLASS}>
                {t("Ask {0}", [name])}
              </button>
            )}
          </div>
        </form>
      ) : (
        <Problem>{t("{0} is not installed, so {1} cannot answer here.", [program, name])}</Problem>
      )}
    </CollapsibleCard>
  );
}
