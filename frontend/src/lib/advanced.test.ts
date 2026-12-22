import { describe, expect, it } from "vitest";
import { hasSetting, pathIsUnderKeys } from "./advanced.js";

describe("hasSetting", () => {
  it("counts values, including zero, but not an empty or a false one", () => {
    expect([0, "a", true, [1]].map(hasSetting)).toEqual([true, true, true, true]);
    expect([undefined, null, "", false].map(hasSetting)).toEqual([false, false, false, false]);
  });
});

describe("pathIsUnderKeys", () => {
  it("matches a key and what's inside it, not a longer name or another place", () => {
    const under = (path: string) => pathIsUnderKeys(path, "$.devices[0]", ["tau", "notch"]);
    expect(under("$.devices[0].tau")).toBe(true);
    expect(under("$.devices[0].notch[2]")).toBe(true);
    expect(under("$.devices[0].notch_q")).toBe(false);
    expect(under("$.devices[0].channels[0].tau")).toBe(false);
    expect(under("$.devices[1].tau")).toBe(false);
  });
});
