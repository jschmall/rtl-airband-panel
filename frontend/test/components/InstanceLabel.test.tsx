import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { formatCenterMHz, InstanceLabel, instanceDescription } from "../../src/components/layout/InstanceLabel.js";
import type { DeviceSummary, InstanceSummary, UnitActiveState } from "../../src/api/client.js";

const inst = (devices: DeviceSummary[], activeState: UnitActiveState = "active", pendingRestart = false) =>
  ({ name: "rtl_151", devices, pendingRestart, status: { activeState } }) as InstanceSummary;
const text = (i: InstanceSummary) => [...render(<InstanceLabel instance={i} />).container.firstElementChild!.children].map((e) => e.textContent);

describe("InstanceLabel", () => {
  it("shows the name and the center frequency", () => {
    expect(text(inst([{ serial: "11", centerFreqHz: 151_752_500 }]))).toEqual(["rtl_151", "151.7525"]);
    expect(text(inst([{ serial: "11" }]))).toEqual(["rtl_151"]);
    expect(text(inst([]))).toEqual(["rtl_151"]);
  });

  it("says how many more SDRs there are", () => {
    expect(text(inst([{ centerFreqHz: 151e6 }, {}]))).toEqual(["rtl_151", "151.000 +1"]);
    expect(text(inst([{}, {}, {}]))).toEqual(["rtl_151", "+2"]);
  });

  it("shows a problem in place of the frequency", () => {
    const sdr = [{ centerFreqHz: 151e6 }];
    expect(text(inst(sdr, "failed", true))).toEqual(["rtl_151", "Failed"]);
    expect(text(inst(sdr, "active", true))).toEqual(["rtl_151", "Restart"]);
    expect(text(inst(sdr, "inactive"))).toEqual(["rtl_151", "Stopped"]);
  });

  it("formats and describes", () => {
    expect([42_430_000, 151_752_500, 169_618_750].map(formatCenterMHz)).toEqual(["42.430", "151.7525", "169.6188"]);
    expect(instanceDescription(inst([{ serial: "1", centerFreqHz: 42_430_000 }, { serial: "2" }, {}], "active", true))).toBe(
      "rtl_151\nSerial number 1, center 42.430 MHz\nSerial number 2\nStatus: Running\nRestart the instance to use the saved changes."
    );
  });
});
