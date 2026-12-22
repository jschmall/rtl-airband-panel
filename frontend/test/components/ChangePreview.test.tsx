import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ChangePreview } from "../../src/components/ChangePreview.js";
import type { PlanReport } from "../../src/api/client.js";

function plan(overrides: Partial<PlanReport> = {}): PlanReport {
  return { method: "live", live: [], restart: [], interrupts: [], baselineKnown: true, ...overrides };
}

describe("ChangePreview", () => {
  it("summarizes a live-appliable change and lists it on demand", async () => {
    render(<ChangePreview plan={plan({ live: ["Device 1: Gain changes to 31 dB."] })} />);
    expect(screen.getByText("You can apply these changes without a restart")).toBeInTheDocument();
    expect(screen.queryByText("Device 1: Gain changes to 31 dB.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { expanded: false }));
    expect(screen.getByText("Device 1: Gain changes to 31 dB.")).toBeInTheDocument();
  });

  it("flags restart-only changes and audio interruptions", async () => {
    render(
      <ChangePreview
        plan={plan({ method: "restart", restart: ["Use local time changed."], interrupts: ["Device 1: the audio stops on 151.3000 MHz."] })}
      />
    );
    expect(screen.getByText("These changes need a restart")).toBeInTheDocument();
    expect(screen.getByText(/the audio stops for a moment/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByText("Use local time changed.")).toBeInTheDocument();
    expect(screen.getByText("Device 1: the audio stops on 151.3000 MHz.")).toBeInTheDocument();
  });

  it("has nothing to expand when the running process is already up to date", () => {
    render(<ChangePreview plan={plan({ method: "no_change" })} />);
    expect(screen.getByText("These settings are active now")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("explains an assumed baseline", async () => {
    render(<ChangePreview plan={plan({ method: "no_change", baselineKnown: false })} />);
    await userEvent.click(screen.getByRole("button"));
    expect(screen.getByText(/The panel did not start this instance/)).toBeInTheDocument();
  });
});
