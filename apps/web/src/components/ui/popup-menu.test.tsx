import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Menu } from "./popup-menu";

afterEach(cleanup);

function Harness() {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [choice, setChoice] = useState("light");

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger ref={triggerRef} aria-label="Preferences">
        Preferences
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner side="top" align="start" sideOffset={8}>
          <Menu.Popup finalFocus={triggerRef}>
            <Menu.RadioGroup value={choice} onValueChange={setChoice}>
              <Menu.RadioItem value="light" closeOnClick>
                Light
              </Menu.RadioItem>
              <Menu.RadioItem value="dark" closeOnClick>
                Dark
              </Menu.RadioItem>
            </Menu.RadioGroup>
            <Menu.Item>Shortcuts</Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

describe("PopupMenu keyboard focus", () => {
  it("focuses the first item on ArrowDown, navigates with arrow keys, and restores trigger focus on close", async () => {
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Preferences" });
    trigger.focus();

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    const light = screen.getByRole("menuitemradio", { name: "Light" });
    const dark = screen.getByRole("menuitemradio", { name: "Dark" });
    const shortcuts = screen.getByRole("menuitem", { name: "Shortcuts" });
    expect(document.activeElement).toBe(light);

    fireEvent.keyDown(light, { key: "ArrowDown" });
    expect(document.activeElement).toBe(dark);

    fireEvent.keyDown(dark, { key: "ArrowDown" });
    expect(document.activeElement).toBe(shortcuts);

    fireEvent.click(dark);
    await Promise.resolve();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});
