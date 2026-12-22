import { describe, expect, it } from "vitest";
import type { InstanceSummary, UnitActiveState } from "../api/client.js";
import { sortByProblem } from "./instance-status.js";

const inst = (name: string, activeState: UnitActiveState = "active", pendingRestart = false) =>
  ({ name, pendingRestart, status: { activeState } }) as InstanceSummary;

describe("sortByProblem", () => {
  it("puts problems first, the worst at the top, then names with numbers in order", () => {
    const list = [inst("rtl_10"), inst("Rtl_9"), inst("a", "activating"), inst("off", "inactive"), inst("z", "active", true), inst("y", "failed")];
    expect(sortByProblem(list).map((i) => i.name)).toEqual(["y", "z", "off", "a", "Rtl_9", "rtl_10"]);
    expect(list[0]!.name).toBe("rtl_10");
  });
});
