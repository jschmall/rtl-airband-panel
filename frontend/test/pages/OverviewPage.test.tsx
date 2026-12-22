import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import { renderPage } from "./harness.js";

const api = vi.hoisted(() => ({ listInstances: vi.fn(), getInstanceStatsSummary: vi.fn(), getHardware: vi.fn() }));
vi.mock("../../src/api/client.js", async (original) => ({ ...(await original<object>()), api }));
const { OverviewPage } = await import("../../src/pages/OverviewPage.js");

const inst = (name: string, activeState: string, lowHz: number, pendingRestart = false) => ({
  name, pendingRestart, searchFields: [], status: { activeState, subState: "" }, frequencies: [lowHz + 5e5],
  deviceWindows: [{ lowHz, highHz: lowHz + 1e6 }], devices: [{ serial: "7", centerFreqHz: lowHz + 5e5 }],
});
const hardware = (name: string, freqHz: number, squelchOpen: boolean) => ({
  name, live: true, devices: [{ index: 0, mode: "multichannel", state: "running", serial: "7", channels: [{ freqHz, squelchOpen, enabled: true, label: "Dispatch" }] }],
});

beforeEach(() => {
  vi.stubGlobal("WebSocket", undefined);
  api.getInstanceStatsSummary.mockResolvedValue({});
  api.listInstances.mockResolvedValue([inst("a", "active", 150e6), inst("b", "failed", 42e6), inst("c", "active", 160e6, true)]);
});

describe("OverviewPage", () => {
  it("shows what receives now, and each SDR's window or problem", async () => {
    api.getHardware.mockResolvedValue({ sampledAtMs: 1, instances: [hardware("a", 150.5e6, true), hardware("c", 160.5e6, false)] });
    renderPage("/", "/", <OverviewPage />);
    expect(await screen.findByText("150.500 MHz")).toBeInTheDocument();
    expect(screen.getByText("Dispatch · a")).toBeInTheDocument();
    expect(screen.getByText(/2 of 3 instances run\. 1 channel receives now\./)).toBeInTheDocument();
    expect(screen.getByText("150.000–151.000")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
    expect(screen.getByText("Restart necessary")).toBeInTheDocument();
  });

  it("says so when there's no live data", async () => {
    api.getHardware.mockRejectedValue(new Error("down"));
    renderPage("/", "/", <OverviewPage />);
    expect(await screen.findByText("Live data is not available.")).toBeInTheDocument();
    expect(screen.getByText("150.000–151.000")).toBeInTheDocument();
  });
});
