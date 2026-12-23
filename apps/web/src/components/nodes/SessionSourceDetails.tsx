import { useNodes, useNodeClock } from "../../hooks/useNodes";
import { t } from "../../i18n/translate";
import { sourceName } from "./SourceBadge";
import { nodeStatus } from "./node-status";

export function SessionSourceDetails({
  sourceNodeId,
  canResume,
  resumeDescriptionId,
}: {
  sourceNodeId: string;
  canResume: boolean;
  resumeDescriptionId: string;
}) {
  const remote = sourceNodeId !== "local";
  const nodes = useNodes(remote);
  const now = useNodeClock(remote);
  const node = nodes.data?.nodes.find((item) => item.id === sourceNodeId);

  if (!remote) {
    // The hero eyebrow already names the local source; the hint only describes the resume button.
    return canResume ? (
      <p id={resumeDescriptionId} className="sr-only">
        {t("Run this command on the machine running CodeSesh, in a POSIX-compatible shell.")}
      </p>
    ) : null;
  }

  return (
    <div className="mt-2 space-y-1 text-xs leading-5 text-[var(--console-muted)]">
      {canResume && (
        <p id={resumeDescriptionId} className="break-words">
          {t("Run this command on {0}, in a POSIX-compatible shell.", [
            sourceName(sourceNodeId, nodes.data?.nodes),
          ])}
        </p>
      )}
      <p>{t("Paths belong to the source machine. Files are not transferred.")}</p>
      <p>
        {nodes.isError || !node ? t("Node status unavailable") : nodeStatus(node, now)}
        {node && (
          <>
            {" · "}
            {node.lastConfirmedAt != null
              ? t("Source last synced: {0}", [new Date(node.lastConfirmedAt).toLocaleString("en")])
              : t("No source sync confirmed yet")}
          </>
        )}
      </p>
    </div>
  );
}
