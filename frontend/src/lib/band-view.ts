import type { HardwareSnapshot, InstanceSummary, SdrHealth } from "../api/client.js";

export interface BandChannel {
  freqHz: number;
  label: string | null;
  /** False for a channel that's configured but turned off. */
  enabled: boolean;
  /** Squelch open: it receives a transmission now. */
  receiving: boolean;
}

/** One SDR's strip in the band view. */
export interface BandRow {
  key: string;
  instance: InstanceSummary;
  /** Set only when the instance has more than one SDR, to tell its rows apart. */
  serial: string | null;
  /** A scan SDR tunes to one channel at a time, so it has no fixed window. */
  scan: boolean;
  /** The instance runs, but rtl_airband reports that this SDR's input doesn't. */
  sdrFailed: boolean;
  lowHz: number;
  highHz: number;
  channels: BandChannel[];
}

export interface ReceivingChannel {
  instance: string;
  freqHz: number;
  label: string | null;
}

/** Room left on each side of a strip that has no capture window to draw. */
const PAD_RATIO = 0.05;
const PAD_MIN_HZ = 50_000;

function rangeOf(channels: readonly BandChannel[]): { lowHz: number; highHz: number } | null {
  if (channels.length === 0) return null;
  const freqs = channels.map((c) => c.freqHz);
  const low = Math.min(...freqs);
  const high = Math.max(...freqs);
  const pad = Math.max((high - low) * PAD_RATIO, PAD_MIN_HZ);
  return { lowHz: low - pad, highHz: high + pad };
}

function liveChannels(sdr: SdrHealth, live: boolean): BandChannel[] {
  return sdr.channels.map((c) => ({ freqHz: c.freqHz, label: c.label, enabled: c.enabled, receiving: live && c.squelchOpen }));
}

const sdrFailed = (sdr: SdrHealth | undefined, live: boolean) => live && sdr !== undefined && sdr.state !== null && sdr.state !== "running";

/**
 * A strip for every SDR, lowest frequency first. The windows come from the
 * instance list; the channels from the hardware snapshot, which says which SDR
 * each is on and whether it receives. Until the snapshot arrives, an instance's
 * plain list of frequencies stands in.
 */
export function bandRows(instances: readonly InstanceSummary[], snapshot: HardwareSnapshot | null): BandRow[] {
  const rows: BandRow[] = [];
  for (const instance of instances) {
    const windows = instance.deviceWindows ?? [];
    const hardware = snapshot?.instances.find((i) => i.name === instance.name);
    const live = hardware?.live ?? false;
    const sdrs = hardware?.devices ?? [];
    const fixed = sdrs.filter((s) => s.mode !== "scan");
    const own: BandRow[] = windows.map((w, i) => {
      // Both lists are in file order without disabled SDRs, so positions agree unless an SDR has no valid window.
      const sdr = fixed.length === windows.length ? fixed[i] : fixed.find((s) => w.serial && s.serial === w.serial);
      const channels = sdr
        ? liveChannels(sdr, live)
        : (instance.frequencies ?? [])
            .filter((hz) => hz >= w.lowHz && hz <= w.highHz)
            .map((freqHz) => ({ freqHz, label: null, enabled: true, receiving: false }));
      return { key: `${instance.name}/${i}`, instance, serial: w.serial || null, scan: false, sdrFailed: sdrFailed(sdr, live), lowHz: w.lowHz, highHz: w.highHz, channels };
    });
    for (const sdr of sdrs) {
      if (sdr.mode !== "scan") continue;
      const channels = liveChannels(sdr, live);
      const range = rangeOf(channels);
      if (range) own.push({ key: `${instance.name}/scan-${sdr.index}`, instance, serial: sdr.serial, scan: true, sdrFailed: sdrFailed(sdr, live), ...range, channels });
    }
    if (own.length === 0) {
      // No window to draw: no channels, a config that can't be read, or a scan SDR before the first snapshot.
      const channels = (instance.frequencies ?? []).map((freqHz) => ({ freqHz, label: null, enabled: true, receiving: false }));
      own.push({ key: `${instance.name}/-`, instance, serial: null, scan: false, sdrFailed: false, ...(rangeOf(channels) ?? { lowHz: 0, highHz: 0 }), channels });
    }
    if (own.length === 1) own[0]!.serial = null;
    rows.push(...own);
  }
  // Ones with nothing to place go last.
  const at = (r: BandRow) => (r.highHz === 0 ? Infinity : r.lowHz);
  return rows.sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)) || a.instance.name.localeCompare(b.instance.name, undefined, { numeric: true }));
}

/** Every channel that receives now, lowest frequency first so that cards keep their order. */
export function receivingChannels(rows: readonly BandRow[]): ReceivingChannel[] {
  return rows
    .flatMap((r) => r.channels.filter((c) => c.receiving).map((c) => ({ instance: r.instance.name, freqHz: c.freqHz, label: c.label })))
    .sort((a, b) => a.freqHz - b.freqHz || a.instance.localeCompare(b.instance));
}

/** Where a frequency sits in a strip, in percent from its left edge. */
export function bandPosition(freqHz: number, row: Pick<BandRow, "lowHz" | "highHz">): number {
  const span = row.highHz - row.lowHz;
  if (span <= 0) return 50;
  return Math.min(100, Math.max(0, ((freqHz - row.lowHz) / span) * 100));
}
