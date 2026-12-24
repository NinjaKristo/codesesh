import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { t } from "../../i18n/translate";
import type { BrainMessage, BrainReference, BrainSource } from "../../lib/brain-api";
import { formatMessageDateTime } from "../../lib/format";
import { sessionRoutePath } from "../../lib/session-indexes";
import { cn } from "../../lib/utils";
import { MarkdownContent } from "../MarkdownContent";
import { NativeSelect } from "../ui/native-select";

export const SOURCE_NAMES: Record<BrainSource, string> = {
  claude: "Claude website chats",
  chatgpt: "ChatGPT website chats",
  sessions: "Coding sessions",
};

export type Scope = "all" | BrainSource;

export function scopeSources(scope: Scope): BrainSource[] {
  return scope === "all" ? ["claude", "chatgpt", "sessions"] : [scope];
}

export function ScopeSelect({
  value,
  onChange,
  label,
}: {
  value: Scope;
  onChange: (scope: Scope) => void;
  label: string;
}) {
  return (
    <NativeSelect
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as Scope)}
      className="h-8 rounded-lg py-0 text-xs"
    >
      <option value="all">{t("Everything")}</option>
      {Object.entries(SOURCE_NAMES).map(([source, name]) => (
        <option key={source} value={source}>
          {t(name)}
        </option>
      ))}
    </NativeSelect>
  );
}

/** Website chats open on this page; coding sessions open in their own reader. */
export function referencePath(reference: BrainReference): string {
  if (reference.source !== "sessions") {
    return `/second-brain?tab=${reference.source}&chat=${reference.conversationId}`;
  }
  const [node, id] = reference.externalId.includes("\n")
    ? reference.externalId.split("\n", 2)
    : [undefined, reference.externalId];
  return sessionRoutePath({
    agentName: reference.agent,
    sessionId: id ?? "",
    ...(node ? { sourceNodeId: node } : {}),
  });
}

export function ReferenceLink({
  reference,
  children,
}: {
  reference: BrainReference;
  children?: ReactNode;
}) {
  return (
    <Link
      to={referencePath(reference)}
      className="flex min-w-0 items-baseline gap-2 rounded-sm text-xs focus-visible:ring-2 focus-visible:ring-[var(--brand)] focus-visible:outline-none"
    >
      {children}
      <span className="min-w-0 truncate font-medium text-[var(--console-text)] hover:underline">
        {reference.title}
      </span>
      <span className="shrink-0 text-[var(--console-muted)]">
        {reference.agent || t(SOURCE_NAMES[reference.source])} ·{" "}
        {formatMessageDateTime(reference.updatedAt)}
      </span>
    </Link>
  );
}

export function ChatMessages({ messages }: { messages: BrainMessage[] }) {
  return (
    <ol className="flex flex-col gap-4">
      {messages.map((message, index) => (
        <li
          key={index}
          data-role={message.role}
          className={cn(
            "min-w-0 text-sm [overflow-wrap:anywhere]",
            message.role === "user" && "rounded-lg bg-[var(--user-message-bg)] px-4 py-3",
          )}
        >
          <p className="mb-1 text-[11px] font-semibold text-[var(--console-muted)]">
            {message.role === "user"
              ? t("You")
              : message.role === "assistant"
                ? t("Assistant")
                : message.role}
          </p>
          <MarkdownContent text={message.text} />
          {message.sources?.length ? (
            <details className="mt-3 text-xs text-[var(--console-muted)]">
              <summary className="cursor-pointer">
                {t("{0} excerpts were sent with this question", [message.sources.length])}
              </summary>
              <ol className="mt-2 flex flex-col gap-1.5">
                {message.sources.map((reference, source) => (
                  <li key={source}>
                    <ReferenceLink reference={reference}>
                      <span className="console-mono shrink-0">[{source + 1}]</span>
                    </ReferenceLink>
                  </li>
                ))}
              </ol>
            </details>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="text-xs text-[var(--console-warning)]">
      {children}
    </p>
  );
}
