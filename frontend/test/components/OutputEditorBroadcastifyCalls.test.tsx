import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AirbandBuild } from "../../src/api/client.js";
import type { Output } from "../../src/types/config.js";
import { OutputEditor } from "../../src/components/OutputEditor.js";
import { defaultBroadcastifyCallsOutput, defaultPulseOutput } from "../../src/lib/defaults.js";
import { REDACTED_SECRET_PLACEHOLDER } from "../../src/lib/secrets.js";
import { AirbandBuildProvider } from "../../src/state/AirbandBuildContext.js";

let latest: Output;

function Harness({ initial, features, excludeTypes, onReveal }: { initial: Output; features: string[]; excludeTypes?: readonly Output["type"][]; onReveal?: (path: string) => Promise<string> }) {
  const [output, setOutput] = useState(initial);
  latest = output;
  return (
    <AirbandBuildProvider value={{ features } as AirbandBuild}>
      <OutputEditor
        output={output}
        outputIndex={0}
        onChange={(_key, next) => setOutput(next)}
        onRemove={() => {}}
        onDuplicate={() => {}}
        excludeTypes={excludeTypes}
        pathPrefix="$.out"
        onRevealSecret={onReveal}
      />
    </AirbandBuildProvider>
  );
}

const FORK = ["fork", "broadcastify_calls"];
const option = () => screen.queryByRole("option", { name: /^broadcastify_calls/ });

async function open(name: RegExp) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name }));
  return user;
}

describe("OutputEditor: broadcastify_calls", () => {
  it("writes the values that the user types, and removes a cleared one", async () => {
    render(<Harness initial={defaultPulseOutput()} features={FORK} />);
    const user = await open(/^Output: pulse/);
    await user.selectOptions(screen.getByLabelText("Output type"), "broadcastify_calls");
    await user.type(screen.getByLabelText(/^System ID/), "1234");
    await user.type(screen.getByLabelText(/^API key/), "made-up-key");
    await user.type(screen.getByLabelText(/^Slot/), "3");
    expect(JSON.parse(JSON.stringify(latest))).toEqual({ type: "broadcastify_calls", system_id: 1234, api_key: "made-up-key", slot: 3 });

    await user.click(screen.getByRole("button", { name: /^Advanced/ }));
    await user.selectOptions(screen.getByLabelText(/^Bit rate/), "16");
    await user.type(screen.getByLabelText(/^Shortest call to send/), "0.5");
    expect(latest).toMatchObject({ bitrate: 16, min_call_seconds: 0.5 });
    await user.clear(screen.getByLabelText(/^Shortest call to send/));
    expect(latest).toMatchObject({ min_call_seconds: undefined });
    expect(screen.queryByLabelText(/^Service address/)).not.toBeInTheDocument();
  });

  it("hides the API key, and gets the real one only on Show", async () => {
    const onReveal = vi.fn().mockResolvedValue("made-up-key");
    render(<Harness initial={{ ...defaultBroadcastifyCallsOutput(), api_key: REDACTED_SECRET_PLACEHOLDER }} features={FORK} onReveal={onReveal} />);
    const user = await open(/^Output: broadcastify_calls/);
    expect(screen.getByLabelText(/^API key/)).toHaveAttribute("type", "password");
    expect(onReveal).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Show" }));
    expect(onReveal).toHaveBeenCalledWith("$.out.api_key");
    expect(screen.getByLabelText(/^API key/)).toHaveValue("made-up-key");
  });

  it("cannot be selected without the function, or where rtl_airband refuses it", async () => {
    const { unmount } = render(<Harness initial={defaultPulseOutput()} features={["fork"]} />);
    await open(/^Output: pulse/);
    expect(option()).toBeDisabled();
    unmount();
    const second = render(<Harness initial={defaultPulseOutput()} features={FORK} excludeTypes={["broadcastify_calls"]} />);
    await open(/^Output: pulse/);
    expect(option()).not.toBeInTheDocument();
    second.unmount();
    // Already in the config: it stays in the list, so that the form shows the correct type.
    render(<Harness initial={defaultBroadcastifyCallsOutput()} features={["fork"]} excludeTypes={["broadcastify_calls"]} />);
    await open(/^Output: broadcastify_calls/);
    expect(screen.getByLabelText("Output type")).toHaveValue("broadcastify_calls");
  });
});
