import type {
  BroadcastifyCallsOutput,
  Channel,
  Device,
  FileOutput,
  IcecastOutput,
  Mixer,
  MixerOutput,
  MixerRemoteInput,
  MixerRemoteOutput,
  MultichannelChannel,
  PulseOutput,
  RawFileOutput,
  RdioScannerConfig,
  RtlAirbandConfig,
  ScanChannel,
  UdpStreamOutput,
} from "../types/config.js";
import { withUiKey } from "./keys.js";

export function defaultPulseOutput(): PulseOutput {
  return withUiKey({ type: "pulse", server: "", sink: "", stream_name: "", continuous: false });
}

export function defaultFileOutput(): FileOutput {
  return withUiKey({
    type: "file",
    directory: "",
    filename_template: "",
    continuous: false,
    split_on_transmission: true,
    min_rx_seconds: 1,
    include_freq: true,
    append: true,
    dated_subdirectories: true,
  });
}

export function defaultRdioScannerConfig(): RdioScannerConfig {
  return { server: "", port: 3000, use_tls: false, api_key: "", talkgroup_id: 0 };
}

export function defaultRawFileOutput(): RawFileOutput {
  return withUiKey({
    type: "rawfile",
    directory: "",
    filename_template: "",
    continuous: false,
    split_on_transmission: false,
    include_freq: true,
    append: true,
    dated_subdirectories: true,
  });
}

export function defaultIcecastOutput(): IcecastOutput {
  return withUiKey({ type: "icecast", server: "", port: 8000, mountpoint: "", username: "source", password: "" });
}

export function defaultUdpStreamOutput(): UdpStreamOutput {
  return withUiKey({ type: "udp_stream", dest_address: "", dest_port: "" });
}

export function defaultMixerOutput(): MixerOutput {
  return withUiKey({ type: "mixer", name: "" });
}

export function defaultMixerRemoteOutput(): MixerRemoteOutput {
  return withUiKey({ type: "mixer_remote", dest_path: "", stream_id: 0 });
}

export function defaultBroadcastifyCallsOutput(): BroadcastifyCallsOutput {
  return withUiKey({ type: "broadcastify_calls", system_id: 0, api_key: "", slot: 0 });
}

export function defaultMixerRemoteInput(): MixerRemoteInput {
  return withUiKey({ listen_path: "", stream_id: 0 });
}

export function defaultChannel(): MultichannelChannel {
  return withUiKey({ freq: 0, afc: 0, modulation: "nfm", outputs: [defaultPulseOutput()] });
}

export function defaultScanChannel(): ScanChannel {
  return withUiKey({ freqs: [0], outputs: [defaultPulseOutput()] });
}

/** Rebuilds a device's channels array to match its mode when the mode toggle changes. */
export function channelsForMode(existing: Channel[], mode: "multichannel" | "scan" | undefined): Channel[] {
  if (mode === "scan") return [defaultScanChannel()];
  return existing.some((c) => "freqs" in c) ? [defaultChannel()] : existing;
}

/** Fields that only apply to a subset of device types; kept out of a device object once its type no longer uses them. */
const TYPE_SPECIFIC_FIELDS = [
  "serial",
  "index",
  "buffers",
  "buffer_size",
  "num_buffers",
  "device_string",
  "channel",
  "antenna",
  "bandwidth",
  "auto_ppm",
  "auto_ppm_interval",
  "auto_ppm_max_ppm",
  "auto_ppm_max_step",
  "auto_ppm_min_voters",
  "auto_ppm_deadband_hz",
] as const;

const FIELDS_BY_TYPE: Record<string, readonly (typeof TYPE_SPECIFIC_FIELDS)[number][]> = {
  rtlsdr: ["serial", "index", "buffers", "buffer_size", "bandwidth", "auto_ppm", "auto_ppm_interval", "auto_ppm_max_ppm", "auto_ppm_max_step", "auto_ppm_min_voters", "auto_ppm_deadband_hz"],
  mirisdr: ["serial", "index", "num_buffers"],
  soapysdr: ["device_string", "channel", "antenna"],
};

/**
 * Strips device fields that don't apply to `newType` (e.g. `device_string`
 * when switching away from soapysdr), so switching types doesn't leave
 * stale, inapplicable values behind in the saved config.
 */
export function deviceForType(device: Device, newType: string): Device {
  const next: Device = { ...device, type: newType };
  const keep = new Set(FIELDS_BY_TYPE[newType] ?? []);
  for (const field of TYPE_SPECIFIC_FIELDS) {
    if (!keep.has(field)) delete next[field];
  }
  return next;
}

/** Strips device fields that don't apply to `newMode` (centerfreq is multichannel-only). */
export function deviceForMode(device: Device, newMode: Device["mode"]): Device {
  const next: Device = { ...device };
  if (newMode === "scan") delete next.centerfreq;
  return next;
}

/**
 * Like `deviceForType`, but layers back in whatever type-specific field
 * values (serial/index/buffers/etc.) were last seen for `newType`, if the
 * caller has a cached snapshot from earlier in the same editing session —
 * so flipping the Type dropdown away and back doesn't retype everything.
 * `cached` is expected to already be scoped to `newType` (see DeviceEditor's
 * per-type ref); other fields (mode, channels, gain, ...) come from the
 * freshly-stripped `device`, not from `cached`, so this only restores what
 * the Type control itself is responsible for.
 */
export function restoreTypeFields(device: Device, cached: Device | undefined, newType: string): Device {
  const stripped = deviceForType(device, newType);
  if (!cached) return stripped;
  const restored: Device = { ...stripped };
  for (const field of FIELDS_BY_TYPE[newType] ?? []) {
    const value = cached[field];
    if (value !== undefined) restored[field] = value as never;
  }
  return restored;
}

/**
 * Like the `deviceForMode`/`channelsForMode` pair, but restores the
 * previous `channels`/`centerfreq` from a cached snapshot for `newMode`
 * instead of rebuilding defaults, if the caller has one from earlier in the
 * same editing session — so flipping the Mode dropdown away and back
 * doesn't lose previously entered channels.
 */
export function restoreModeFields(device: Device, cached: Device | undefined, newMode: Device["mode"]): Device {
  const baseline: Device = { ...deviceForMode(device, newMode), mode: newMode, channels: channelsForMode(device.channels, newMode) };
  if (!cached) return baseline;
  return { ...baseline, channels: cached.channels, centerfreq: cached.centerfreq };
}

export function defaultDevice(): Device {
  return withUiKey({
    type: "rtlsdr",
    serial: "",
    gain: 0,
    centerfreq: 0,
    sample_rate: 0,
    correction: 0,
    channels: [defaultChannel()],
  });
}

export function defaultMixer(): Mixer {
  return withUiKey({ name: "", outputs: [] });
}

export function defaultConfig(): RtlAirbandConfig {
  return {
    multiple_demod_threads: true,
    multiple_output_threads: true,
    stats_filepath: "",
    localtime: true,
    devices: [defaultDevice()],
  };
}
