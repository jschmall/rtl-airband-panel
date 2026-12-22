import { useState } from "react";
import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Device } from "../../src/types/config.js";
import { DeviceEditor } from "../../src/components/DeviceEditor.js";
import { defaultDevice } from "../../src/lib/defaults.js";

/** DeviceEditor is controlled, same as OutputEditor -- see that test file. */
function Harness() {
  const [device, setDevice] = useState<Device>(defaultDevice());
  return (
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
  );
}

describe("DeviceEditor type-switch value memory", () => {
  it("restores a type-specific field's value when switching back to a previously-visited type", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));

    const serialInput = screen.getByLabelText(/^Serial number/);
    await user.type(serialInput, "00000042");
    expect(serialInput).toHaveValue("00000042");

    // soapysdr has no Serial field -- it uses a device string instead.
    await user.selectOptions(screen.getByLabelText(/^Type/), "soapysdr");
    expect(screen.queryByLabelText(/^Serial number/)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^Type/), "rtlsdr");
    expect(screen.getByLabelText(/^Serial number/)).toHaveValue("00000042");
  });

  it("hides tuner bandwidth for non-rtlsdr types and restores its value when switching back to rtlsdr", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));

    await user.click(screen.getByRole("button", { name: /^Advanced/ }));
    const bandwidthInput = screen.getByLabelText(/Tuner bandwidth/);
    await user.type(bandwidthInput, "8000000");
    expect(bandwidthInput).toHaveValue(8000000);

    // Neither mirisdr nor soapysdr support device-level tuner bandwidth (rtlsdr-only feature).
    await user.selectOptions(screen.getByLabelText(/^Type/), "mirisdr");
    expect(screen.queryByLabelText(/Tuner bandwidth/)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^Type/), "rtlsdr");
    expect(screen.getByLabelText(/Tuner bandwidth/)).toHaveValue(8000000);
  });

  it("restores previously entered channels when switching mode back to multichannel", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));

    // The default device starts with one multichannel channel at 0 Hz; give it a
    // distinguishing frequency so we can tell it survived the round trip.
    await user.click(screen.getByRole("button", { name: /^Channel 0\.0000 MHz$/ }));
    const freqInput = screen.getByLabelText(/^Frequency \(Hz\)/);
    await user.clear(freqInput);
    await user.type(freqInput, "151160000");
    expect(freqInput).toHaveValue(151160000);

    await user.selectOptions(screen.getByLabelText(/^Mode/), "scan");
    expect(screen.queryByText(/Channel 151\.1600 MHz/)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^Mode/), "multichannel");
    expect(screen.getByText("Channel 151.1600 MHz")).toBeInTheDocument();
  });
});

describe("DeviceEditor reserve_channels field", () => {
  it("accepts a value on a multichannel device, and hides the field in scan mode", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));

    await user.click(screen.getByRole("button", { name: /^Advanced/ }));
    const reserveInput = screen.getByLabelText(/Reserve channels/);
    await user.type(reserveInput, "4");
    expect(reserveInput).toHaveValue(4);

    await user.selectOptions(screen.getByLabelText(/^Mode/), "scan");
    expect(screen.queryByLabelText(/Reserve channels/)).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText(/^Mode/), "multichannel");
    expect(screen.getByLabelText(/Reserve channels/)).toHaveValue(4);
  });
});

describe("DeviceEditor frequency-range summary", () => {
  it("shows the occupied channel range and usable window above the channel list", async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));

    // defaultDevice() starts with centerfreq 0, sample_rate 0, and one channel at freq 0 --
    // a degenerate but valid case: single-channel range collapses to one value, and the
    // usable window (bwLimit = 0) collapses to the same centerfreq on both sides.
    expect(screen.getByText("Channel: 0.0000 MHz. SDR window: 0.0000–0.0000 MHz")).toBeInTheDocument();
  });
});

describe("DeviceEditor gain", () => {
  it("accepts a decimal gain as it's typed", async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));
    const gain = screen.getByLabelText(/^Gain/);
    await user.clear(gain);
    await user.type(gain, "37.2");
    expect(gain).toHaveValue("37.2");
  });
});

describe("DeviceEditor auto_ppm", () => {
  function Spy({ onDevice }: { onDevice: (d: Device) => void }) {
    const [device, setDevice] = useState<Device>(defaultDevice());
    return (
      <DeviceEditor
        device={device}
        deviceIndex={0}
        onChange={(_key, next) => {
          setDevice(next);
          onDevice(next);
        }}
        onRemove={() => {}}
        onDuplicate={() => {}}
        pathPrefix="$.test"
        channelTargets={[]}
        onCopyOutputToChannel={() => {}}
      />
    );
  }

  it("has three states, shows parameters only while set, and clears them all when unset", async () => {
    const user = userEvent.setup();
    let latest: Device | undefined;
    render(<Spy onDevice={(d) => (latest = d)} />);
    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));

    await user.click(screen.getByRole("button", { name: /^Advanced/ }));
    const select = screen.getByLabelText(/^Automatic correction/);
    expect(select).toHaveValue("unset");
    expect(screen.queryByLabelText(/^Correction interval/)).not.toBeInTheDocument();

    await user.selectOptions(select, "off");
    expect(latest?.auto_ppm).toBe(false);
    await user.type(screen.getByLabelText(/^Correction interval/), "60");
    expect(latest?.auto_ppm_interval).toBe(60);

    await user.selectOptions(select, "on");
    expect(latest?.auto_ppm).toBe(true);
    expect(latest?.auto_ppm_interval).toBe(60);

    await user.selectOptions(select, "unset");
    expect(latest && "auto_ppm" in latest).toBe(false);
    expect(latest && "auto_ppm_interval" in latest).toBe(false);
  });

  it("sets the voting keys, clears them when unset, and hides min voters in scan mode", async () => {
    const user = userEvent.setup();
    let latest: Device | undefined;
    render(<Spy onDevice={(d) => (latest = d)} />);
    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));
    await user.click(screen.getByRole("button", { name: /^Advanced/ }));
    const select = screen.getByLabelText(/^Automatic correction/);
    await user.selectOptions(select, "on");

    await user.type(screen.getByLabelText(/^Error to ignore/), "50");
    expect(latest?.auto_ppm_deadband_hz).toBe(50);

    await user.selectOptions(screen.getByLabelText(/^Mode/), "scan");
    expect(screen.queryByLabelText(/^Minimum channels in agreement/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/^Mode/), "multichannel");

    await user.type(screen.getByLabelText(/^Minimum channels in agreement/), "2");
    expect(latest?.auto_ppm_min_voters).toBe(2);
    // A stray value stays visible in scan mode, so it can be cleared.
    await user.selectOptions(screen.getByLabelText(/^Mode/), "scan");
    expect(screen.getByLabelText(/^Minimum channels in agreement/)).toHaveValue(2);
    await user.selectOptions(screen.getByLabelText(/^Mode/), "multichannel");

    await user.selectOptions(select, "unset");
    expect(latest && "auto_ppm_min_voters" in latest).toBe(false);
    expect(latest && "auto_ppm_deadband_hz" in latest).toBe(false);
  });

  it("is rtlsdr only", async () => {
    const user = userEvent.setup();
    let latest: Device | undefined;
    render(<Spy onDevice={(d) => (latest = d)} />);
    await user.click(screen.getByRole("button", { name: /^Device: rtlsdr/ }));
    await user.selectOptions(screen.getByLabelText(/^Automatic correction/), "on");

    await user.selectOptions(screen.getByLabelText(/^Type/), "soapysdr");
    expect(screen.queryByLabelText(/^Automatic correction/)).not.toBeInTheDocument();
    expect(latest && "auto_ppm" in latest).toBe(false);
  });
});
