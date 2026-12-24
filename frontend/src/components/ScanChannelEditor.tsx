import { memo, useCallback, useMemo, useRef } from "react";
import type { Output, ScanChannel } from "../types/config.js";
import { Advanced } from "./Advanced.js";
import { StateSelect } from "./StateSelect.js";
import { Field } from "./Field.js";
import { Collapsible } from "./Collapsible.js";
import { DraftInput } from "./DraftInput.js";
import { OutputEditor } from "./OutputEditor.js";
import { addButtonClass, inputClass, nestedCardClass, removeButtonClass, responsiveGrid2 } from "./styles.js";
import { appendItem, duplicateAt, removeAt, updateAt } from "../lib/array-utils.js";
import { defaultPulseOutput } from "../lib/defaults.js";
import {
  formatNumberList,
  formatNumberOrList,
  formatStringList,
  numberOrUndefined,
  parseNumberList,
  parseNumberOrList,
  parseStringListOrUndefined,
} from "../lib/number-utils.js";
import { CHANNEL_TOOLTIPS } from "../lib/config-descriptions.js";
import { cloneWithNewUiKeys, uiKeyOf } from "../lib/keys.js";
import { pathStartsWith } from "../lib/validation-path.js";
import type { ChannelTarget } from "../lib/channel-targets.js";

const ADVANCED_SCAN_CHANNEL = ["modulations", "afc", "notch", "notch_q", "highpass", "lowpass", "tau"] as const;

/** rtl_airband refuses this output in scan mode. */
const NOT_IN_SCAN = ["broadcastify_calls"] as const;

interface ScanChannelEditorProps {
  channel: ScanChannel;
  deviceIndex: number;
  channelIndex: number;
  onChange: (channel: ScanChannel) => void;
  pathPrefix: string;
  jumpTarget?: { path: string; nonce: number } | null;
  onRevealSecret?: (fieldPath: string) => Promise<string>;
  /** Every channel an output can be copied to, across the whole instance -- see OutputEditor. */
  channelTargets: ChannelTarget[];
  onCopyOutputToChannel: (output: Output, target: ChannelTarget) => void;
}

/**
 * Editor for a scan-mode device's single channel. Most fields accept either
 * one value (applied to every scanned frequency) or a comma-separated list
 * with one entry per frequency, matching RTLSDR-Airband's own config
 * grammar (e.g. `squelch_threshold = ( -30, -25, 0, -35 );`).
 */
export const ScanChannelEditor = memo(function ScanChannelEditor({
  channel,
  deviceIndex,
  channelIndex,
  onChange,
  pathPrefix,
  jumpTarget,
  onRevealSecret,
  channelTargets,
  onCopyOutputToChannel,
}: ScanChannelEditorProps) {
  const openSignal = jumpTarget && pathStartsWith(jumpTarget.path, pathPrefix) ? jumpTarget.nonce : undefined;
  // Mirrors `channel` so the output-level callbacks below can look up an output's
  // current index by its uiKeyOf key at call time -- same pattern as ChannelEditor's
  // channelRef.
  const channelRef = useRef(channel);
  channelRef.current = channel;
  const handleOutputChange = useCallback(
    (key: string | number, next: Output) => {
      const outputs = channelRef.current.outputs;
      const idx = outputs.findIndex((o, i) => uiKeyOf(o, i) === key);
      if (idx === -1) return;
      onChange({ ...channelRef.current, outputs: updateAt(outputs, idx, next) });
    },
    [onChange]
  );
  const handleOutputRemove = useCallback(
    (key: string | number) => {
      const outputs = channelRef.current.outputs;
      const idx = outputs.findIndex((o, i) => uiKeyOf(o, i) === key);
      if (idx === -1) return;
      onChange({ ...channelRef.current, outputs: removeAt(outputs, idx) });
    },
    [onChange]
  );
  const handleOutputDuplicate = useCallback(
    (key: string | number) => {
      const outputs = channelRef.current.outputs;
      const idx = outputs.findIndex((o, i) => uiKeyOf(o, i) === key);
      if (idx === -1) return;
      onChange({ ...channelRef.current, outputs: duplicateAt(outputs, idx, cloneWithNewUiKeys) });
    },
    [onChange]
  );
  // A scan channel is always index 0 within its own device, so its own targets are
  // excluded the same way ChannelEditor excludes itself. useMemo for the same
  // reason as ChannelEditor's copyTargets -- see its comment.
  const copyTargets = useMemo(
    () => channelTargets.filter((t) => !(t.deviceIndex === deviceIndex && t.channelIndex === channelIndex)),
    [channelTargets, deviceIndex, channelIndex]
  );
  return (
    <Collapsible
      openSignal={openSignal}
      className={`${nestedCardClass} bg-slate-800`}
      titleClassName="font-medium text-slate-200"
      title={`Scan channel: ${channel.freqs.length} frequencies`}
      headerActions={
        <StateSelect item={channel} onChange={onChange} label="the scan channel" tooltip={CHANNEL_TOOLTIPS.disable} />
      }
    >
      <p className="text-xs text-slate-400">Put a comma between the values for each frequency. One value applies to all the frequencies.</p>
      <div className={responsiveGrid2}>
        <Field label="Frequencies (Hz)" tooltip={CHANNEL_TOOLTIPS.freqs}>
          <DraftInput
            className={inputClass}
            placeholder="118100000, 121500000"
            value={channel.freqs}
            parse={parseNumberList}
            format={formatNumberList}
            onChange={(freqs) => onChange({ ...channel, freqs })}
          />
        </Field>
        <Field label="Labels" tooltip={CHANNEL_TOOLTIPS.labels}>
          <DraftInput
            className={inputClass}
            placeholder="Tower, Guard"
            value={channel.labels}
            parse={parseStringListOrUndefined}
            format={formatStringList}
            onChange={(labels) => onChange({ ...channel, labels })}
          />
        </Field>
        <Field label="Modulation" tooltip={CHANNEL_TOOLTIPS.modulation}>
          <select
            className={inputClass}
            value={channel.modulation ?? ""}
            onChange={(e) => onChange({ ...channel, modulation: e.target.value || undefined })}
          >
            <option value="">Default (am)</option>
            <option value="nfm">nfm</option>
            <option value="am">am</option>
          </select>
        </Field>
        <NumberOrListField label="Bandwidth (Hz)" placeholder="Default" tooltip={CHANNEL_TOOLTIPS.bandwidth} value={channel.bandwidth} onChange={(v) => onChange({ ...channel, bandwidth: v })} />
        <NumberOrListField label="Ampfactor" placeholder="Default: 1.0" tooltip={CHANNEL_TOOLTIPS.ampfactor} value={channel.ampfactor} onChange={(v) => onChange({ ...channel, ampfactor: v })} />
        <NumberOrListField label="CTCSS (Hz)" placeholder="None" tooltip={CHANNEL_TOOLTIPS.ctcss} value={channel.ctcss} onChange={(v) => onChange({ ...channel, ctcss: v })} />
        <NumberOrListField
          label="Squelch level (dBFS)" placeholder="Automatic"
          tooltip={CHANNEL_TOOLTIPS.squelchThreshold}
          value={channel.squelch_threshold}
          onChange={(v) => onChange({ ...channel, squelch_threshold: v })}
        />
        <NumberOrListField
          label="Squelch SNR (dB)" placeholder="Automatic"
          tooltip={CHANNEL_TOOLTIPS.squelchSnrThreshold}
          value={channel.squelch_snr_threshold}
          onChange={(v) => onChange({ ...channel, squelch_snr_threshold: v })}
        />
        <Advanced of={channel} keys={ADVANCED_SCAN_CHANNEL} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
          <div className={responsiveGrid2}>
            <Field label="Modulation for each frequency" tooltip={CHANNEL_TOOLTIPS.modulations}>
              <DraftInput
                className={inputClass}
                placeholder="am, nfm"
                value={channel.modulations}
                parse={parseStringListOrUndefined}
                format={formatStringList}
                onChange={(modulations) => onChange({ ...channel, modulations })}
              />
            </Field>
            <Field label="AFC" tooltip={CHANNEL_TOOLTIPS.afc}>
              <input
                type="number"
                className={inputClass}
                placeholder="Default: 0"
                value={channel.afc ?? ""}
                onChange={(e) => onChange({ ...channel, afc: numberOrUndefined(e.target.value) })}
              />
            </Field>
            <NumberOrListField label="Notch filter (Hz)" placeholder="None" tooltip={CHANNEL_TOOLTIPS.notch} value={channel.notch} onChange={(v) => onChange({ ...channel, notch: v })} />
            <NumberOrListField label="Notch filter Q" placeholder="Default: 10.0" tooltip={CHANNEL_TOOLTIPS.notchQ} value={channel.notch_q} onChange={(v) => onChange({ ...channel, notch_q: v })} />
            <Field label="High-pass filter (Hz)" tooltip={CHANNEL_TOOLTIPS.highpass}>
              <input
                type="number"
                className={inputClass}
                placeholder="Default: 100"
                value={channel.highpass ?? ""}
                onChange={(e) => onChange({ ...channel, highpass: numberOrUndefined(e.target.value) })}
              />
            </Field>
            <Field label="Low-pass filter (Hz)" tooltip={CHANNEL_TOOLTIPS.lowpass}>
              <input
                type="number"
                className={inputClass}
                placeholder="Default: 2500"
                value={channel.lowpass ?? ""}
                onChange={(e) => onChange({ ...channel, lowpass: numberOrUndefined(e.target.value) })}
              />
            </Field>
            <Field label="Tau (µs)" tooltip={CHANNEL_TOOLTIPS.tauChannel}>
              <input
                type="number"
                className={inputClass}
                placeholder="Device setting"
                value={channel.tau ?? ""}
                onChange={(e) => onChange({ ...channel, tau: numberOrUndefined(e.target.value) })}
              />
            </Field>
          </div>
        </Advanced>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between">
          <h5 className="text-sm font-medium text-slate-400">Outputs for all the frequencies</h5>
          <button
            type="button"
            className={addButtonClass}
            onClick={() => onChange({ ...channel, outputs: appendItem(channel.outputs, defaultPulseOutput()) })}
          >
            + Add output
          </button>
        </div>
        {channel.outputs.map((output, i) => (
          <OutputEditor
            key={uiKeyOf(output, i)}
            output={output}
            outputIndex={i}
            excludeTypes={NOT_IN_SCAN}
            onChange={handleOutputChange}
            onRemove={handleOutputRemove}
            onDuplicate={handleOutputDuplicate}
            pathPrefix={`${pathPrefix}.outputs[${i}]`}
            jumpTarget={jumpTarget}
            onRevealSecret={onRevealSecret}
            channelTargets={copyTargets}
            onCopyOutputToChannel={onCopyOutputToChannel}
          />
        ))}
      </div>
    </Collapsible>
  );
});

function NumberOrListField({
  label,
  placeholder,
  tooltip,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  tooltip?: string;
  value: number | number[] | undefined;
  onChange: (value: number | number[] | undefined) => void;
}) {
  return (
    <Field label={label} tooltip={tooltip}>
      <DraftInput className={inputClass} placeholder={placeholder} value={value} parse={parseNumberOrList} format={formatNumberOrList} onChange={onChange} />
    </Field>
  );
}
