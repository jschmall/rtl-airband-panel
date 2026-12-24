import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AirbandBuild } from "../../src/api/client.js";
import type { Device, MultichannelChannel } from "../../src/types/config.js";
import { DeviceEditor } from "../../src/components/DeviceEditor.js";
import { defaultDevice } from "../../src/lib/defaults.js";
import { AirbandBuildProvider } from "../../src/state/AirbandBuildContext.js";

const LABEL = /^Use for automatic correction/;
let latest: Device;

function build(...features: string[]): AirbandBuild {
  return { features } as AirbandBuild;
}

function Harness({ autoPpm, channel, airband }: { autoPpm?: boolean; channel?: Partial<MultichannelChannel>; airband: AirbandBuild }) {
  const [device, setDevice] = useState<Device>(() => {
    const d = defaultDevice();
    const first = { ...d.channels[0], ...channel } as MultichannelChannel;
    return { ...d, auto_ppm: autoPpm, channels: [first] };
  });
  latest = device;
  return (
    <AirbandBuildProvider value={airband}>
      <DeviceEditor
        device={device}
        deviceIndex={0}
        onChange={(_key, next) => setDevice(next)}
        onRemove={() => {}}
        onDuplicate={() => {}}
        pathPrefix="$.test"
        channelTargets={[]}
        onCopyOutputToChannel={() => {}}
      />
    </AirbandBuildProvider>
  );
}

async function openChannelAdvanced() {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));
  await user.click(screen.getByRole("button", { name: /^Channel 0\.0000 MHz/ }));
  for (const b of screen.getAllByRole("button", { name: /^Advanced/ })) await user.click(b);
  return user;
}

const reference = () => (latest.channels[0] as MultichannelChannel).ppm_reference;

describe("ChannelEditor: Use for automatic correction", () => {
  it("writes false when cleared, and removes the key when selected again", async () => {
    render(<Harness autoPpm airband={build("fork", "auto_ppm", "ppm_reference")} />);
    const user = await openChannelAdvanced();
    const box = screen.getByRole("checkbox", { name: LABEL });
    expect(box).toBeChecked();
    await user.click(box);
    expect(reference()).toBe(false);
    // A new channel already has AFC set, so this is the second.
    expect(screen.getByRole("button", { name: /^Advanced\s*\(2 set\)/ })).toBeInTheDocument();
    await user.click(box);
    expect(reference()).toBeUndefined();
  });

  it("is hidden without automatic correction, or on a build that does not have it", async () => {
    const { unmount } = render(<Harness airband={build("fork", "auto_ppm", "ppm_reference")} />);
    await openChannelAdvanced();
    expect(screen.queryByRole("checkbox", { name: LABEL })).not.toBeInTheDocument();
    unmount();
    render(<Harness autoPpm airband={build("fork", "auto_ppm")} />);
    await openChannelAdvanced();
    expect(screen.queryByRole("checkbox", { name: LABEL })).not.toBeInTheDocument();
  });

  it("stays visible with a value already there, so that it can be cleared", async () => {
    render(<Harness autoPpm channel={{ ppm_reference: false }} airband={build("fork", "auto_ppm")} />);
    const user = await openChannelAdvanced();
    await user.click(screen.getByRole("checkbox", { name: LABEL }));
    expect(reference()).toBeUndefined();
  });
});
