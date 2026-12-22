import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { MultichannelChannel, Mixer } from "../../src/types/config.js";
import { ChannelEditor } from "../../src/components/ChannelEditor.js";
import { MixerEditor } from "../../src/components/MixerEditor.js";
import type { Switches } from "../../src/lib/row-state.js";
import type { AirbandBuild } from "../../src/api/client.js";
import { AirbandBuildProvider } from "../../src/state/AirbandBuildContext.js";
import { defaultChannel, defaultMixer } from "../../src/lib/defaults.js";

let latest: Switches;

function ChannelHarness() {
  const [channel, setChannel] = useState<MultichannelChannel>(defaultChannel());
  return (
    <ChannelEditor
      channel={channel}
      deviceIndex={0}
      channelIndex={0}
      onChange={(_key, next) => {
        setChannel(next);
        latest = next;
      }}
      onRemove={() => {}}
      onDuplicate={() => {}}
      pathPrefix="$.test"
      channelTargets={[]}
      onCopyOutputToChannel={() => {}}
    />
  );
}

function MixerHarness() {
  const [mixer, setMixer] = useState<Mixer>(defaultMixer());
  return (
    <MixerEditor
      mixer={mixer}
      mixerIndex={0}
      onChange={(_key, next) => {
        setMixer(next);
        latest = next;
      }}
      onRemove={() => {}}
      onDuplicate={() => {}}
      pathPrefix="$.test"
      channelTargets={[]}
      onCopyOutputToChannel={() => {}}
    />
  );
}

const options = (select: HTMLElement) => [...(select as HTMLSelectElement).options].map((o) => o.textContent);

describe("state of a channel or a mixer", () => {
  it.each([
    ["channel", <ChannelHarness key="c" />, /^State of Channel/],
    ["mixer", <MixerHarness key="m" />, /^State of mixer/],
  ])("sets one switch for each state of a %s", async (_, harness, name) => {
    const user = userEvent.setup();
    render(harness);
    const select = screen.getByRole("combobox", { name });
    expect(select).toHaveValue("on");
    expect(options(select)).toEqual(["On", "Standby", "Off"]);

    await user.selectOptions(select, "Standby");
    expect(latest.enabled).toBe(false);
    expect(latest.disable).toBeUndefined();

    await user.selectOptions(select, "Off");
    expect(latest.disable).toBe(true);
    expect(select).toHaveValue("off");

    await user.selectOptions(select, "On");
    expect(latest.disable).toBeUndefined();
    expect(latest.enabled).not.toBe(false);
  });

  it("has no Standby on a build that can't turn it on live", () => {
    render(
      <AirbandBuildProvider value={{ kind: "stock", version: "v5.1.1", binary: "/usr/bin/rtl_airband", features: [] } as unknown as AirbandBuild}>
        <MixerHarness />
      </AirbandBuildProvider>
    );
    expect(options(screen.getByRole("combobox", { name: /^State of mixer/ }))).toEqual(["On", "Off"]);
  });
});
