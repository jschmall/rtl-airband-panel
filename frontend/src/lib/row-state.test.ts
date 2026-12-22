import { describe, expect, it } from "vitest";
import { rowState, withRowState, type Switches } from "./row-state.js";

describe("rowState", () => {
  it.each<[Switches, string]>([
    [{}, "on"],
    [{ disable: false, enabled: true }, "on"],
    [{ enabled: false }, "standby"],
    [{ disable: true }, "off"],
    [{ disable: true, enabled: false }, "off"],
  ])("%j is %s", (item, state) => expect(rowState(item)).toBe(state));
});

describe("withRowState", () => {
  it("adds only the switch that a state needs", () => {
    expect(withRowState({}, "off")).toEqual({ disable: true });
    expect(withRowState({}, "standby")).toEqual({ enabled: false });
    expect(withRowState({ disable: true }, "on")).toEqual({});
  });

  it("turns everything on from both switches off", () => {
    expect(withRowState({ disable: true, enabled: false }, "on")).toEqual({ enabled: true });
    expect(withRowState({ disable: true, enabled: false }, "standby")).toEqual({ enabled: false });
  });

  it("reaches each state from each other one, and keeps the rest of the item", () => {
    const starts: Switches[] = [{}, { disable: true }, { enabled: false }, { disable: true, enabled: false }, { disable: false, enabled: true }];
    for (const start of starts) {
      for (const state of ["on", "standby", "off"] as const) {
        const next = withRowState({ ...start, name: "a" }, state);
        expect(rowState(next)).toBe(state);
        expect(next.name).toBe("a");
      }
    }
  });
});
