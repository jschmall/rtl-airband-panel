import { describe, expect, it } from "vitest";
import type { HardwareSnapshot, InstanceSummary } from "../api/client.js";
import { bandPosition, bandRows, receivingChannels } from "./band-view.js";

const inst = (name: string, extra: Partial<InstanceSummary>) => ({ name, status: { activeState: "active" }, ...extra }) as InstanceSummary;
const ch = (freqHz: number, squelchOpen = false, label: string | null = null) => ({ freqHz, squelchOpen, label, enabled: true });
const snap = (...instances: unknown[]) => ({ sampledAtMs: 0, instances }) as unknown as HardwareSnapshot;

const TWO = inst("two", {
  deviceWindows: [
    { serial: "1", lowHz: 150e6, highHz: 152e6 },
    { serial: "2", lowHz: 151e6, highHz: 153e6 },
  ],
  frequencies: [150.5e6, 151.5e6],
});

describe("bandRows", () => {
  it("uses the config's frequencies until the snapshot arrives", () => {
    const [a, b] = bandRows([TWO], null);
    expect(a!.channels.map((c) => c.freqHz)).toEqual([150.5e6, 151.5e6]);
    expect(b!.channels.map((c) => c.freqHz)).toEqual([151.5e6]);
    expect([a!.serial, b!.serial]).toEqual(["1", "2"]);
  });

  it("then puts each channel on its own SDR", () => {
    const rows = bandRows([TWO], snap({ name: "two", live: true, devices: [
      { index: 0, mode: "multichannel", state: "running", serial: "1", channels: [ch(150.5e6)] },
      { index: 1, mode: "multichannel", state: "failed", serial: "2", channels: [ch(151.5e6, true, "Dispatch")] },
    ] }));
    expect(rows.map((r) => r.channels.length)).toEqual([1, 1]);
    expect(rows.map((r) => r.sdrFailed)).toEqual([false, true]);
    expect(receivingChannels(rows)).toEqual([{ instance: "two", freqHz: 151.5e6, label: "Dispatch" }]);
  });

  it("doesn't call a channel receiving when the readings aren't live", () => {
    const rows = bandRows([TWO], snap({ name: "two", live: false, devices: [
      { index: 0, mode: "multichannel", state: null, serial: "1", channels: [ch(150.5e6, true)] },
      { index: 1, mode: "multichannel", state: null, serial: "2", channels: [] },
    ] }));
    expect(receivingChannels(rows)).toEqual([]);
  });

  it("gives a scan SDR a strip around its channels", () => {
    const scan = inst("scan", { deviceWindows: [], frequencies: [118e6, 120e6] });
    const [row] = bandRows([scan], snap({ name: "scan", live: true, devices: [{ index: 0, mode: "scan", state: "running", serial: "9", channels: [ch(118e6), ch(120e6)] }] }));
    expect(row).toMatchObject({ scan: true, serial: null, lowHz: 117.9e6, highHz: 120.1e6 });
  });

  it("sorts by frequency and keeps an instance without channels, last", () => {
    const rows = bandRows([inst("empty", {}), TWO, inst("low", { deviceWindows: [{ lowHz: 42e6, highHz: 43e6 }] })], null);
    expect(rows.map((r) => r.instance.name)).toEqual(["low", "two", "two", "empty"]);
  });

  it("places a frequency inside the strip", () => {
    const row = { lowHz: 100, highHz: 200 };
    expect([100, 150, 250].map((hz) => bandPosition(hz, row))).toEqual([0, 50, 100]);
    expect(bandPosition(5, { lowHz: 0, highHz: 0 })).toBe(50);
  });
});
