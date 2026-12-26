import type { ReactElement } from "react";
import type { StatSample } from "../../api/client.js";
import { Collapsible } from "../Collapsible.js";
import { deviceMetricTooltip } from "../../lib/stats-descriptions.js";
import { friendlyMetricLabel } from "../../lib/stats-format.js";
import { resolveDeviceChannelLabel, type MixerLookups } from "../../lib/stats-mixer-labels.js";
import { Tooltip } from "../Tooltip.js";

interface OutputStatsProps {
  /** Non-channel latest samples (device + mixer counters), unfiltered -- this picks out the mixer/device-channel/process-wide-labeled ones itself. */
  samples: StatSample[];
  mixerLookups: MixerLookups;
}

interface MixerInputRow {
  key: string;
  inputIndex: number;
  label: string;
  value: number;
}

interface OutputCounterRow {
  key: string;
  metric: string;
  output: string;
  value: number;
}

type OutputGroupKind = "mixer" | "device-channel" | "process-wide";

interface OutputGroup {
  key: string;
  kind: OutputGroupKind;
  title: string;
  /** Only ever set for kind === "mixer" -- device-channel/process-wide groups have no overrun figure to show. */
  outputOverruns: number | undefined;
  /** Only ever populated for kind === "mixer". */
  inputs: MixerInputRow[];
  /** Every other mixer/device-channel/process-wide-labeled counter (icecast/lame/file/udp_stream/pulse/rdio_scanner health, added alongside output_overrun_count) -- see OUTPUT_FAILURE_METRICS for which of these count as an actual failure. */
  otherOutputCounters: OutputCounterRow[];
}

/**
 * Mirrors crates/panel/src/stats.rs's OUTPUT_FAILURE_METRICS --
 * kept in sync by hand since stats types aren't shared between the two
 * workspaces (see stats-descriptions.ts / stats-format.ts for the same
 * pattern). Drives the collapsed card's "N output failures" flag, same
 * exclusions as the landing-page outputFailureTotal rollup: backlog-exceeded
 * is a subset of disconnect, pulse underflow/overflow are expected under
 * normal load, and output_slow_count is about the same event as an output
 * overrun. Also used to catch the rdio_scanner_* and broadcastify_calls_* counters, which are
 * process-wide and may carry no `output` label at all.
 */
const OUTPUT_FAILURE_METRICS = new Set([
  "icecast_disconnect_count",
  "lame_encode_failure_count",
  "file_write_failure_count",
  "udp_stream_dropped_packet_count",
  "pulse_disconnect_count",
  "rdio_scanner_queue_drop_count",
  "rdio_scanner_upload_failure_count",
  "broadcastify_calls_rejected_count",
  "broadcastify_calls_late_count",
  "broadcastify_calls_queue_drop_count",
  "broadcastify_calls_register_failure_count",
  "broadcastify_calls_audio_failure_count",
]);

/** Counters of successful work: a high value is good, so it is not amber. */
const SUCCESS_METRICS = new Set(["broadcastify_calls_uploaded_count", "broadcastify_calls_duplicate_count"]);

/**
 * Counters that rtl_airband writes for every output, or on every instance
 * whose build has the function. A 0 says nothing there, so it has no row and
 * makes no card.
 */
function isHiddenAtZero(metric: string): boolean {
  return metric === "output_slow_count" || metric.startsWith("broadcastify_calls_");
}

/**
 * True for any sample OutputStats groups into a card, so callers (the Stats
 * page's flat device-counter tile grid) know not to also render it as its
 * own tile. Single source of truth for "what counts as an output counter",
 * shared with buildOutputGroups below so the two can't drift apart.
 */
export function isOutputCounterSample(sample: StatSample): boolean {
  if (sample.labels["mixer"] !== undefined) return true;
  if (sample.metric === "output_overrun_count" || sample.metric === "buffer_overflow_count" || sample.metric === "buffer_underrun_count") {
    return false;
  }
  return sample.labels["output"] !== undefined || OUTPUT_FAILURE_METRICS.has(sample.metric) || SUCCESS_METRICS.has(sample.metric);
}

function buildOutputGroups(samples: StatSample[], lookups: MixerLookups): OutputGroup[] {
  const groups = new Map<string, OutputGroup>();
  const getGroup = (key: string, kind: OutputGroupKind, title: string): OutputGroup => {
    let group = groups.get(key);
    if (!group) {
      group = { key, kind, title, outputOverruns: undefined, inputs: [], otherOutputCounters: [] };
      groups.set(key, group);
    }
    return group;
  };

  for (const sample of samples) {
    if (sample.value === 0 && isHiddenAtZero(sample.metric)) continue;
    const mixerIndex = sample.labels["mixer"];

    if (mixerIndex !== undefined) {
      const group = getGroup(`mixer:${mixerIndex}`, "mixer", `Mixer ${lookups.mixerNames.get(mixerIndex) ?? mixerIndex}`);
      if (sample.metric === "output_overrun_count") {
        group.outputOverruns = sample.value;
      } else if (sample.metric === "input_overrun_count") {
        const inputIndexText = sample.labels["input"];
        if (inputIndexText === undefined) continue;
        const inputIndex = Number(inputIndexText);
        const label = lookups.inputChannels.get(`${mixerIndex}:${inputIndexText}`) ?? `Input ${inputIndexText}`;
        group.inputs.push({ key: `${mixerIndex}:${inputIndexText}`, inputIndex, label, value: sample.value });
      } else {
        const output = sample.labels["output"];
        if (output === undefined) continue;
        group.otherOutputCounters.push({ key: `${output}:${sample.metric}`, metric: sample.metric, output, value: sample.value });
      }
      continue;
    }

    // Not mixer-labeled. Buffer health and device-level output overruns are
    // owned by the Stats page's existing flat-tile / buffer-health
    // rendering -- this component must not touch them.
    if (sample.metric === "output_overrun_count" || sample.metric === "buffer_overflow_count" || sample.metric === "buffer_underrun_count") {
      continue;
    }

    const output = sample.labels["output"];
    if (output === undefined && !OUTPUT_FAILURE_METRICS.has(sample.metric) && !SUCCESS_METRICS.has(sample.metric)) continue;

    const device = sample.labels["device"];
    const channel = sample.labels["channel"];
    const group =
      device !== undefined && channel !== undefined
        ? getGroup(
            `device:${device}:channel:${channel}`,
            "device-channel",
            resolveDeviceChannelLabel(device, channel, lookups) ?? `Device ${device}, Channel ${channel}`
          )
        : getGroup("process-wide", "process-wide", "Full instance");
    group.otherOutputCounters.push({ key: `${output ?? "none"}:${sample.metric}`, metric: sample.metric, output: output ?? "—", value: sample.value });
  }

  for (const group of groups.values()) {
    group.inputs.sort((a, b) => a.inputIndex - b.inputIndex);
    group.otherOutputCounters.sort((a, b) => a.output.localeCompare(b.output) || a.metric.localeCompare(b.metric));
  }

  const kindOrder: Record<OutputGroupKind, number> = { mixer: 0, "device-channel": 1, "process-wide": 2 };
  return [...groups.values()].sort(
    (a, b) => kindOrder[a.kind] - kindOrder[b.kind] || a.title.localeCompare(b.title, undefined, { numeric: true })
  );
}

function outputFailureTotal(group: OutputGroup): number {
  return group.otherOutputCounters.filter((c) => OUTPUT_FAILURE_METRICS.has(c.metric)).reduce((sum, c) => sum + c.value, 0);
}

function OutputGroupCard({ group }: { group: OutputGroup }) {
  const inputsWithDrops = group.inputs.filter((i) => i.value > 0).length;
  const failureTotal = outputFailureTotal(group);

  const summaryParts = [
    group.outputOverruns !== undefined && (
      <span key="overruns">
        Output overruns:{" "}
        <span className={group.outputOverruns > 0 ? "font-semibold text-amber-300" : "text-slate-200"}>{group.outputOverruns}</span>
      </span>
    ),
    group.inputs.length > 0 && (
      <span key="inputs">
        <span className={inputsWithDrops > 0 ? "font-semibold text-amber-300" : "text-slate-200"}>{inputsWithDrops}</span> of{" "}
        {group.inputs.length} input{group.inputs.length === 1 ? "" : "s"} with lost audio
      </span>
    ),
    group.otherOutputCounters.length > 0 && (
      <span key="failures">
        <span className={failureTotal > 0 ? "font-semibold text-amber-300" : "text-slate-200"}>{failureTotal}</span> output failure
        {failureTotal === 1 ? "" : "s"}
      </span>
    ),
  ].filter((part): part is ReactElement => Boolean(part));

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900/60 p-4">
      <Collapsible
        // On a compact screen the summary always takes its own line below (basis-full),
        // so the title can have the whole width and wrap; beside it, from lg: up, the
        // title stays on one line.
        title={<span className="block font-medium text-slate-200 lg:truncate">{group.title}</span>}
        headerActions={
          <span className="basis-full pl-5 text-xs text-slate-400 lg:shrink-0 lg:basis-auto lg:pl-0">
            {summaryParts.map((part, i) => (
              <span key={part.key}>
                {i > 0 && ", "}
                {part}
              </span>
            ))}
          </span>
        }
      >
        {group.inputs.length > 0 && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400">
                <th className="py-1 pr-4">Input</th>
                <th className="py-1 pr-4 text-right">Overruns</th>
              </tr>
            </thead>
            <tbody>
              {group.inputs.map((input) => (
                <tr key={input.key} className="border-t border-slate-800 text-slate-300">
                  <td className="py-1 pr-4">{input.label}</td>
                  <td className={`py-1 pr-4 text-right tabular-nums ${input.value > 0 ? "font-semibold text-amber-300" : ""}`}>
                    {input.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {group.otherOutputCounters.length > 0 && (
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-slate-400">
                <th className="py-1 pr-4">Output counter</th>
                <th className="py-1 pr-4">Output</th>
                <th className="py-1 pr-4 text-right">Value</th>
              </tr>
            </thead>
            <tbody>
              {group.otherOutputCounters.map((counter) => {
                const tooltip = deviceMetricTooltip(counter.metric);
                const label = friendlyMetricLabel(counter.metric);
                return (
                  <tr key={counter.key} className="border-t border-slate-800 text-slate-300">
                    <td className="py-1 pr-4">
                      {tooltip ? (
                        <Tooltip content={tooltip} className="cursor-help underline decoration-dotted decoration-slate-600 underline-offset-2">
                          {label}
                        </Tooltip>
                      ) : (
                        label
                      )}
                    </td>
                    <td className="py-1 pr-4">{counter.output}</td>
                    <td className={`py-1 pr-4 text-right tabular-nums ${counter.value > 0 && !SUCCESS_METRICS.has(counter.metric) ? "font-semibold text-amber-300" : ""}`}>
                      {counter.value}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Collapsible>
    </div>
  );
}

/**
 * Per-mixer, per-channel-output, and process-wide output/input health
 * counters, collapsed to a one-line summary by default so an instance with
 * many channels/outputs doesn't dominate the page with one tile per
 * metric -- expand a card to see its full breakdown.
 */
export function OutputStats({ samples, mixerLookups }: OutputStatsProps) {
  const groups = buildOutputGroups(samples, mixerLookups);
  if (groups.length === 0) return null;

  return (
    <Collapsible title={<span className="text-sm font-medium text-slate-400">Output counters</span>} defaultOpen={false}>
      {groups.map((group) => (
        <OutputGroupCard key={group.key} group={group} />
      ))}
    </Collapsible>
  );
}
