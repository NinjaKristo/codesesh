/** Fills the numbered slots of a UI message: `t("{0} sessions", [3])`. */
export function t(message: string, values: readonly (string | number)[] = []): string {
  return message.replace(/\{(\d+)\}/g, (placeholder, index: string) =>
    values[Number(index)] == null ? placeholder : String(values[Number(index)]),
  );
}
