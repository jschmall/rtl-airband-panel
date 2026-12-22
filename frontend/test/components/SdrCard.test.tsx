import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import type { SdrHealth } from "../../src/api/client.js";
import { SdrCard } from "../../src/components/hardware/SdrCard.js";
import type { SdrIssue } from "../../src/lib/hardware-format.js";
import { UnsavedChangesProvider } from "../../src/state/UnsavedChangesContext.js";

const sdr = {
  index: 0,
  configIndex: 0,
  driver: "rtlsdr",
  serial: "42",
  mode: "multichannel",
  state: "running",
  centerFreqHz: 120e6,
  sampleRateHz: 2.56e6,
  tunerBandwidthHz: null,
  gainDb: 33.8,
  correction: 0,
  correctionUnit: "ppm",
  autoPpm: null,
  peakDbfs: -6,
  headroomDb: 6,
  clippedPerSec: null,
  overflowsPerSec: null,
  noiseFloorDbfs: -40,
  freqErrorPpm: null,
  freqErrorSamples: 0,
  suggestedCorrection: null,
  channels: [],
} as unknown as SdrHealth;

const card = (issues: SdrIssue[]) => (
  <MemoryRouter>
    <UnsavedChangesProvider>
      <SdrCard instance="tower" sdr={sdr} live history={[]} issues={issues} />
    </UnsavedChangesProvider>
  </MemoryRouter>
);
const toggle = () => screen.getByRole("button", { name: /SN 42/ });
const BAD: SdrIssue = { level: "critical", text: "The SDR loses samples" };

describe("SdrCard", () => {
  it("is one line for a healthy SDR, and opens on a press", async () => {
    render(card([{ level: "info", text: "optional" }]));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Noise floor")).not.toBeInTheDocument();
    await userEvent.click(toggle());
    expect(screen.getByText("Noise floor")).toBeInTheDocument();
  });

  it("opens for a problem, names it, and stays open after it", () => {
    const { rerender } = render(card([]));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    rerender(card([BAD]));
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("listitem")).toHaveTextContent(BAD.text);
    rerender(card([]));
    expect(toggle()).toHaveAttribute("aria-expanded", "true");
  });

  it("stays closed once someone closes it, while the problem continues", async () => {
    const { rerender } = render(card([BAD]));
    await userEvent.click(toggle());
    rerender(card([{ ...BAD }]));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
  });

  it("names a problem from the log on the line, without opening", () => {
    render(card([{ level: "warn", text: "3 problems in the log", fromLog: true }]));
    expect(toggle()).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("link", { name: "Show errors" })).toBeInTheDocument();
  });
});
