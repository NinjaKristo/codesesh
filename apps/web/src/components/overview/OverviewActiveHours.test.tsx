import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OverviewActiveHours } from "./OverviewActiveHours";

const counts = Array<number>(84).fill(0);
counts[0] = 4;
counts[12] = 1;
const activity = { timeZone: "Asia/Shanghai", counts };
afterEach(cleanup);

describe("active hours chart", () => {
  it("labels the week and its time zone", () => {
    render(<OverviewActiveHours activity={activity} />);
    expect(screen.getAllByRole("rowheader").map((header) => header.textContent)).toEqual([
      "Sun",
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
    ]);
    expect(screen.getByText(/Time zone: Asia\/Shanghai/)).toBeTruthy();
  });

  it("summarizes the busiest slot, period shares and weekend share", () => {
    render(<OverviewActiveHours activity={activity} />);
    expect(screen.getByText("Most active").parentElement!.textContent).toContain("Sun 00:00–02:00");
    const share = (term: string) => screen.getByText(term).nextElementSibling?.textContent;
    expect(share("Overnight")).toBe("100%");
    expect(share("Evening")).toBe("0%");
    expect(share("Weekend")).toBe("80%");
  });

  it("opens the slot tooltip on the first tap when focus precedes click", () => {
    render(<OverviewActiveHours activity={activity} />);
    const cell = screen.getByRole("button", { name: "Sun · 00:00–02:00 · 4 user messages" });
    vi.spyOn(cell, "matches").mockReturnValue(false);

    fireEvent.focus(cell);
    fireEvent.click(cell);

    expect(screen.getByRole("tooltip").textContent).toContain("4 user messages");
  });
});
