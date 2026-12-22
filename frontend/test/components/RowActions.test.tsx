import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

let compact = false;

beforeEach(() => {
  compact = false;
  // use-media.ts keeps its MediaQueryLists, so each test gets its own copy of it.
  vi.resetModules();
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return compact;
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => vi.unstubAllGlobals());

async function setup(onRemove = () => {}) {
  const { RowActions, OffBadge } = await import("../../src/components/RowActions.js");
  return render(
    <>
      <p>
        Row
        <OffBadge item={{ disable: true }} />
        <OffBadge item={{ enabled: false }} />
        <OffBadge item={{ enabled: true }} />
      </p>
      <RowActions label="channel 1" inline={<input type="checkbox" aria-label="State" />}>
        <button type="button" onClick={onRemove}>
          Remove
        </button>
      </RowActions>
    </>
  );
}

const menu = () => screen.getByRole("button", { name: "Actions for channel 1" });
const remove = () => screen.queryByRole("button", { name: "Remove" });

describe("RowActions", () => {
  it("shows only the inline control beside the menu on a wide screen, without badges", async () => {
    const user = userEvent.setup();
    await setup();
    expect(screen.getByRole("checkbox", { name: "State" })).toBeInTheDocument();
    expect(remove()).not.toBeInTheDocument();
    expect(screen.queryByText(/^(off|standby)$/)).not.toBeInTheDocument();
    await user.click(menu());
    expect(remove()).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  });

  it("puts it in the menu on a compact one, and says what's off", async () => {
    compact = true;
    const onRemove = vi.fn();
    const user = userEvent.setup();
    await setup(onRemove);
    expect(screen.getAllByText(/^(off|standby)$/).map((e) => e.textContent)).toEqual(["off", "standby"]);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();

    await user.click(menu());
    await user.click(screen.getByRole("checkbox", { name: "State" }));
    expect(menu()).toHaveAttribute("aria-expanded", "true"); // a checkbox leaves it open
    await user.click(remove()!);
    expect(onRemove).toHaveBeenCalledOnce();
    expect(remove()).not.toBeInTheDocument();
    expect(menu()).toHaveFocus();
  });

  it("closes on Escape, returning focus, and on a press outside", async () => {
    compact = true;
    const user = userEvent.setup();
    await setup();
    await user.click(menu());
    await user.keyboard("{Escape}");
    expect(remove()).not.toBeInTheDocument();
    expect(menu()).toHaveFocus();
    await user.click(menu());
    await user.click(screen.getByText("Row"));
    expect(remove()).not.toBeInTheDocument();
  });
});
