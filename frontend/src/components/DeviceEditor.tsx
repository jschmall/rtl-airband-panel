import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Device, MultichannelChannel, Output, ScanChannel } from "../types/config.js";
import {
  AUTO_PPM_DEADBAND_HZ_RANGE,
  AUTO_PPM_INTERVAL_RANGE,
  AUTO_PPM_MAX_PPM_RANGE,
  AUTO_PPM_MAX_STEP_RANGE,
  AUTO_PPM_MIN_VOTERS_RANGE,
  DEFAULT_AUTO_PPM_DEADBAND_HZ,
  DEFAULT_AUTO_PPM_INTERVAL,
  DEFAULT_AUTO_PPM_MAX_PPM,
  DEFAULT_AUTO_PPM_MAX_STEP,
  DEFAULT_AUTO_PPM_MIN_VOTERS,
  RTLSDR_COMMON_SAMPLE_RATES_HZ,
} from "../generated/constants.js";
import { DndContext, KeyboardSensor, MouseSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Advanced } from "./Advanced.js";
import { StateSelect } from "./StateSelect.js";
import { Field } from "./Field.js";
import { Collapsible } from "./Collapsible.js";
import { DraftInput } from "./DraftInput.js";
import { ChannelEditor } from "./ChannelEditor.js";
import { ScanChannelEditor } from "./ScanChannelEditor.js";
import { OffBadge, RowActions } from "./RowActions.js";
import { addButtonClass, inputClass, removeButtonClass, responsiveGrid3, sectionCardClass } from "./styles.js";
import { appendItem, duplicateAt, moveAt, removeAt, updateAt } from "../lib/array-utils.js";
import { defaultChannel, defaultScanChannel, restoreModeFields, restoreTypeFields } from "../lib/defaults.js";
import { formatMsps, numberOrUndefined } from "../lib/number-utils.js";
import { cloneWithNewUiKeys, uiKeyOf } from "../lib/keys.js";
import { pathStartsWith } from "../lib/validation-path.js";
import { DEVICE_TOOLTIPS } from "../lib/config-descriptions.js";
import { useForkFeature } from "../state/AirbandBuildContext.js";
import { isMultichannelChannel, isScanChannel, type ChannelTarget } from "../lib/channel-targets.js";
import { channelFrequencyRangeHz, deviceUsableWindowHz } from "../lib/frequency-range.js";

/** Wraps a channel row with a drag handle for reordering -- outputs within a channel are never draggable, so this only ever wraps a whole ChannelEditor. */
function SortableChannelRow({ id, children }: { id: string | number; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 };
  return (
    <div ref={setNodeRef} style={style} className="relative flex items-start gap-2">
      <button
        type="button"
        {...attributes}
        {...listeners}
        // p-3 (not p-2) brings this closer to the ~44px touch-target guideline that
        // matters now that touch-drag (TouchSensor, below) is a real, tuned input path,
        // not just tolerated incidentally by the pointer sensor.
        // Compact: laid over the start of the row's own header (which leaves room for it)
        // rather than taking a column of width from everything in the channel.
        className="absolute -left-3 top-2 z-[1] cursor-grab select-none rounded p-3 text-lg leading-none text-slate-500 hover:text-slate-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-500 active:cursor-grabbing lg:static lg:mt-1.5"
        aria-label="Move the channel. Drag it, or use the arrow keys."
        title="Drag to move the channel. You can also use the arrow keys."
      >
        ⠿
      </button>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

/** Matches a channel search filter against frequency (MHz or raw Hz), label, and modulation. */
function channelMatchesFilter(channel: MultichannelChannel, filter: string): boolean {
  const f = filter.trim().toLowerCase();
  if (f === "") return true;
  return (
    (channel.freq / 1e6).toFixed(4).includes(f) ||
    String(channel.freq).includes(f) ||
    (channel.label?.toLowerCase().includes(f) ?? false) ||
    (channel.modulation?.toLowerCase().includes(f) ?? false)
  );
}

interface DeviceEditorProps {
  /** Remembers whether this section is open under this key; see Collapsible. */
  persistKey?: string;
  device: Device;
  deviceIndex: number;
  onChange: (key: string | number, next: Device) => void;
  onRemove: (key: string | number) => void;
  onDuplicate: (key: string | number) => void;
  pathPrefix: string;
  jumpTarget?: { path: string; nonce: number } | null;
  onRevealSecret?: (fieldPath: string) => Promise<string>;
  /** Every channel an output can be copied to, across the whole instance -- see OutputEditor. */
  channelTargets: ChannelTarget[];
  onCopyOutputToChannel: (output: Output, target: ChannelTarget) => void;
}

const DEVICE_TYPES = ["rtlsdr", "mirisdr", "soapysdr"] as const;

const ADVANCED_DEVICE = ["index", "auto_ppm_interval", "auto_ppm_max_ppm", "auto_ppm_max_step", "auto_ppm_min_voters", "auto_ppm_deadband_hz", "bandwidth", "tau", "reserve_channels", "buffers", "buffer_size", "num_buffers", "channel", "antenna"] as const;

/** auto_ppm's three states: the key absent, or present as true/false. */
function autoPpmChoice(device: Device): "unset" | "on" | "off" {
  return device.auto_ppm === undefined ? "unset" : device.auto_ppm ? "on" : "off";
}

/**
 * Automatic PPM correction (fork v6.6.0+, rtlsdr only). Standby keeps the key
 * as false: the fork only sets a device up for auto_ppm when the key is there
 * at startup, so it can then be turned on live.
 */
function AutoPpmField({ device, onChange }: { device: Device; onChange: (d: Device) => void }) {
  const choice = autoPpmChoice(device);
  return (
      <Field label="Automatic correction" tooltip={DEVICE_TOOLTIPS.autoPpm} requires="auto_ppm" hasValue={choice !== "unset"}>
        <select
          className={inputClass}
          value={choice}
          onChange={(e) => {
            const v = e.target.value;
            if (v === "unset") {
              const {
                auto_ppm: _a,
                auto_ppm_interval: _i,
                auto_ppm_max_ppm: _m,
                auto_ppm_max_step: _s,
                auto_ppm_min_voters: _v,
                auto_ppm_deadband_hz: _d,
                ...rest
              } = device;
              onChange(rest);
            } else {
              onChange({ ...device, auto_ppm: v === "on" });
            }
          }}
        >
          <option value="unset">Off</option>
          <option value="on">On</option>
          <option value="off">Standby</option>
        </select>
      </Field>
  );
}

/** auto_ppm's limits. They only show while the key is present, since rtl_airband ignores them otherwise. */
function AutoPpmLimits({ device, onChange }: { device: Device; onChange: (d: Device) => void }) {
  const hasValue = autoPpmChoice(device) !== "unset";
  const param = (
    key: "auto_ppm_interval" | "auto_ppm_max_ppm" | "auto_ppm_max_step" | "auto_ppm_min_voters" | "auto_ppm_deadband_hz",
    label: string,
    fallback: number,
    tooltip: string,
    range: { min: number; max: number },
    // The voting keys came later (fork v7.3.0): an older build can only clear a value already there.
    requires: { feature: string; hasValue: boolean } = { feature: "auto_ppm", hasValue },
  ) => (
    <Field label={label} tooltip={tooltip} requires={requires.feature} hasValue={requires.hasValue}>
      <input
        type="number"
        min={range.min}
        max={range.max}
        step="1"
        className={inputClass}
        placeholder={`Default: ${fallback}`}
        value={device[key] ?? ""}
        onChange={(e) => onChange({ ...device, [key]: numberOrUndefined(e.target.value) })}
      />
    </Field>
  );
  if (!hasValue) return null;
  return (
    <>
          {param("auto_ppm_interval", "Correction interval (s)", DEFAULT_AUTO_PPM_INTERVAL, DEVICE_TOOLTIPS.autoPpmInterval, AUTO_PPM_INTERVAL_RANGE)}
          {param("auto_ppm_max_ppm", "Maximum correction (ppm)", DEFAULT_AUTO_PPM_MAX_PPM, DEVICE_TOOLTIPS.autoPpmMaxPpm, AUTO_PPM_MAX_PPM_RANGE)}
          {param("auto_ppm_max_step", "Maximum step (ppm)", DEFAULT_AUTO_PPM_MAX_STEP, DEVICE_TOOLTIPS.autoPpmMaxStep, AUTO_PPM_MAX_STEP_RANGE)}
          {/* A scan device only ever has one voter, so show this there only to clear a stray value. */}
          {(device.mode !== "scan" || device.auto_ppm_min_voters !== undefined) &&
            param("auto_ppm_min_voters", "Minimum channels in agreement", DEFAULT_AUTO_PPM_MIN_VOTERS, DEVICE_TOOLTIPS.autoPpmMinVoters, AUTO_PPM_MIN_VOTERS_RANGE, {
              feature: "auto_ppm_voting",
              hasValue: device.auto_ppm_min_voters !== undefined,
            })}
          {param("auto_ppm_deadband_hz", "Error to ignore (Hz)", DEFAULT_AUTO_PPM_DEADBAND_HZ, DEVICE_TOOLTIPS.autoPpmDeadbandHz, AUTO_PPM_DEADBAND_HZ_RANGE, {
            feature: "auto_ppm_voting",
            hasValue: device.auto_ppm_deadband_hz !== undefined,
          })}
    </>
  );
}

function gainToText(gain: number | string | undefined): string {
  return gain === undefined ? "" : String(gain);
}

/** Numeric-looking gain text (e.g. rtlsdr's "29") becomes a number; anything else (e.g. SoapySDR's "LNA=32,VGA=20") stays a string. */
function parseGain(text: string): number | string | undefined {
  if (text === "") return undefined;
  const n = Number(text);
  return Number.isFinite(n) && text.trim() !== "" ? n : text;
}

export const DeviceEditor = memo(function DeviceEditor({
  device,
  deviceIndex,
  onChange,
  onRemove,
  onDuplicate,
  pathPrefix,
  jumpTarget,
  onRevealSecret,
  channelTargets,
  onCopyOutputToChannel,
  persistKey,
}: DeviceEditorProps) {
  const deviceKey = uiKeyOf(device, deviceIndex);
  // Stable across renders (identity depends only on onChange/deviceKey, not on device's
  // own content) so this can eventually be handed down unwrapped -- see ConfigEditor's
  // handleCopyOutputToChannel for the same ref-free pattern (no ref needed here since
  // `next` is always supplied fresh by the caller, never read back out of stale state).
  const emitChange = useCallback((next: Device) => onChange(deviceKey, next), [onChange, deviceKey]);
  // Mirrors `device` so the channel-level callbacks below can look up a channel's
  // current index by its uiKeyOf key at call time, same pattern as ConfigEditor's
  // configRef -- keeps their identity stable across renders where the *device*
  // reference changes for reasons unrelated to its own channels array.
  const deviceRef = useRef(device);
  deviceRef.current = device;
  const openSignal = jumpTarget && pathStartsWith(jumpTarget.path, pathPrefix) ? jumpTarget.nonce : undefined;
  const isSoapy = device.type === "soapysdr";
  const isMiri = device.type === "mirisdr";
  const isRtl = device.type === "rtlsdr";
  // Fork v7.2.0+ sizes USB transfers to the sample rate and picks the buffer count to match.
  const autoUsbSizing = useForkFeature("usb_chunk_sizing");
  const isScan = device.mode === "scan";

  // At-a-glance occupied range + usable-window summary shown above the channel list --
  // see frequency-range.ts. deviceUsableWindowHz mirrors crates/airband-validate's
  // frequency_window check exactly, so this can never disagree with that check's warning.
  const channelRange = channelFrequencyRangeHz(device);
  const usableWindow = deviceUsableWindowHz(device);
  const formatMHz = (hz: number) => (hz / 1e6).toFixed(4);
  const frequencyRangeSummary = channelRange
    ? `${channelRange.min === channelRange.max ? "Channel" : "Channels"}: ${formatMHz(channelRange.min)}` +
      `${channelRange.min === channelRange.max ? "" : `–${formatMHz(channelRange.max)}`} MHz` +
      (usableWindow ? `. SDR window: ${formatMHz(usableWindow.min)}–${formatMHz(usableWindow.max)} MHz` : "")
    : undefined;

  // Remembers the last-edited device state for each Type and each Mode visited in this
  // editing session, so flipping either dropdown away and back restores what was there
  // instead of resetting to defaults. Session-only (a ref, not part of the saved config).
  const lastByType = useRef<Partial<Record<string, Device>>>({});
  const lastByMode = useRef<Partial<Record<"multichannel" | "scan", Device>>>({});
  useEffect(() => {
    lastByType.current[device.type] = device;
    lastByMode.current[device.mode === "scan" ? "scan" : "multichannel"] = device;
  }, [device]);

  // Keeps each channel's real index in device.channels (needed by onChange/onRemove/
  // onDuplicate below) alongside the filtered view, so filtering never renumbers edits.
  const [channelFilter, setChannelFilter] = useState("");
  // A jump-to-field click should win over an active filter -- otherwise clicking a
  // validation error for a channel the filter currently hides would silently do nothing.
  useEffect(() => {
    if (openSignal) setChannelFilter("");
  }, [openSignal]);
  const indexedChannels = device.channels
    .map((channel, i) => ({ channel, i }))
    .filter((entry): entry is { channel: MultichannelChannel; i: number } => isMultichannelChannel(entry.channel));
  const visibleChannels = indexedChannels.filter(({ channel }) => channelMatchesFilter(channel, channelFilter));

  // Forces the sample-rate field into free-text "Custom" mode even if the user types
  // their way back to a value that happens to match a curated rate -- otherwise the
  // input would jump back to dropdown mode mid-edit, which is disorienting. Reset to
  // false (deriving from the value instead) whenever the dropdown itself picks a
  // curated rate or "Default".
  const [forceCustomSampleRate, setForceCustomSampleRate] = useState(false);
  const isCuratedSampleRate = device.sample_rate === undefined || RTLSDR_COMMON_SAMPLE_RATES_HZ.includes(device.sample_rate);
  const showCustomSampleRate = forceCustomSampleRate || !isCuratedSampleRate;

  // Briefly highlights a just-duplicated channel so it's obvious which one is new,
  // rather than leaving the user to spot it among the rest of the list. Cleared by
  // timeout rather than left to fade indefinitely -- matches jumpTarget's "signal
  // that resolves itself" shape, just kept local since nothing outside this
  // component needs to know about it.
  const [justDuplicatedKey, setJustDuplicatedKey] = useState<string | number | null>(null);
  useEffect(() => {
    if (justDuplicatedKey === null) return;
    const timeout = setTimeout(() => setJustDuplicatedKey(null), 2500);
    return () => clearTimeout(timeout);
  }, [justDuplicatedKey]);

  // Three stable callbacks (not one closure per channel) so ChannelEditor's
  // React.memo can bail out on siblings -- same pattern as ConfigEditor's
  // handleDeviceChange/Remove/Duplicate, looking up the channel's current index
  // by its uiKeyOf key via deviceRef at call time.
  const handleChannelChange = useCallback(
    (key: string | number, next: MultichannelChannel) => {
      const channels = deviceRef.current.channels;
      const idx = channels.findIndex((c, i) => uiKeyOf(c, i) === key);
      if (idx === -1) return;
      emitChange({ ...deviceRef.current, channels: updateAt(channels, idx, next) });
    },
    [emitChange]
  );
  const handleChannelRemove = useCallback(
    (key: string | number) => {
      const channels = deviceRef.current.channels;
      const idx = channels.findIndex((c, i) => uiKeyOf(c, i) === key);
      if (idx === -1) return;
      emitChange({ ...deviceRef.current, channels: removeAt(channels, idx) });
    },
    [emitChange]
  );
  const handleChannelDuplicate = useCallback(
    (key: string | number) => {
      const channels = deviceRef.current.channels;
      const idx = channels.findIndex((c, i) => uiKeyOf(c, i) === key);
      if (idx === -1) return;
      const nextChannels = duplicateAt(channels, idx, cloneWithNewUiKeys);
      emitChange({ ...deviceRef.current, channels: nextChannels });
      setJustDuplicatedKey(uiKeyOf(nextChannels[idx + 1]!, idx + 1));
    },
    [emitChange]
  );
  // Only one ScanChannelEditor per device (never a list), so no key-based lookup
  // is needed -- a single stable callback is enough.
  const handleScanChannelChange = useCallback(
    (next: ScanChannel) => emitChange({ ...deviceRef.current, channels: [next] }),
    [emitChange]
  );

  // MouseSensor/TouchSensor (rather than a single PointerSensor for both) so each input
  // modality gets its own activation constraint -- a touch needs a short press-and-hold
  // (delay/tolerance) so a vertical swipe-to-scroll on the channel list isn't mistaken
  // for a drag-start, whereas a mouse can start dragging immediately after a small
  // move (distance). Registering PointerSensor alongside TouchSensor instead would
  // double up: modern touchscreens fire both pointer and touch events for the same
  // gesture, so the two sensors would race for the same interaction.
  // KeyboardSensor makes reordering possible without a mouse/touch at all -- without it,
  // a keyboard-only user simply has no way to reorder channels.
  const dragSensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Drag-and-drop reorders device.channels itself (by real index), not the currently-
  // rendered/filtered view -- so a reorder is well-defined even while a filter narrows
  // which rows are shown.
  function handleChannelDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = visibleChannels.find(({ channel, i }) => uiKeyOf(channel, i) === active.id);
    const to = visibleChannels.find(({ channel, i }) => uiKeyOf(channel, i) === over.id);
    if (!from || !to) return;
    emitChange({ ...device, channels: moveAt(device.channels, from.i, to.i) });
  }

  return (
    <Collapsible
      openSignal={openSignal}
      persistKey={persistKey}
      className={`${sectionCardClass} bg-slate-900`}
      titleClassName="text-lg font-semibold text-slate-100"
      title={
        <>
          Device: {device.type}
          {device.centerfreq !== undefined ? ` (${(device.centerfreq / 1e6).toFixed(3)} MHz)` : ""}
          <OffBadge item={device} />
        </>
      }
      headerActions={
        <RowActions
          label={`device ${device.type}`}
          inline={<StateSelect item={device} onChange={emitChange} label={`device ${device.type}`} tooltip={DEVICE_TOOLTIPS.disable} />}
        >
          <button type="button" onClick={() => onDuplicate(deviceKey)} className={addButtonClass}>
            Duplicate device
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Remove the device ${device.type}? This also removes its channels and outputs.`)) onRemove(deviceKey);
            }}
            className={removeButtonClass}
          >
            Remove device
          </button>
        </RowActions>
      }
    >
      <div className={responsiveGrid3}>
        <Field label="Type" tooltip={DEVICE_TOOLTIPS.type}>
          <select
            className={inputClass}
            value={device.type}
            onChange={(e) => emitChange(restoreTypeFields(device, lastByType.current[e.target.value], e.target.value))}
          >
            {DEVICE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Mode" tooltip={DEVICE_TOOLTIPS.mode}>
          <select
            className={inputClass}
            value={device.mode ?? ""}
            onChange={(e) => {
              const mode = (e.target.value || undefined) as Device["mode"];
              const modeKey = mode === "scan" ? "scan" : "multichannel";
              emitChange(restoreModeFields(device, lastByMode.current[modeKey], mode));
            }}
          >
            <option value="">Default (multichannel)</option>
            <option value="multichannel">multichannel</option>
            <option value="scan">scan</option>
          </select>
        </Field>
        {!isSoapy && (
            <Field label="Serial number" tooltip={DEVICE_TOOLTIPS.serial}>
              <input
                className={inputClass}
                value={device.serial ?? ""}
                onChange={(e) => emitChange({ ...device, serial: e.target.value || undefined })}
              />
            </Field>
        )}
        <Field
          label="Gain (dB)"
          tooltip={isSoapy ? DEVICE_TOOLTIPS.gainSoapy : DEVICE_TOOLTIPS.gain}
        >
          <DraftInput
            className={inputClass}
            placeholder={isSoapy ? "Automatic" : undefined}
            value={device.gain}
            parse={parseGain}
            format={gainToText}
            onChange={(gain) => emitChange({ ...device, gain })}
          />
        </Field>
        {!isScan && (
          <Field label="Center frequency (Hz)" tooltip={DEVICE_TOOLTIPS.centerfreq}>
            <input
              type="number"
              className={inputClass}
              value={device.centerfreq ?? ""}
              onChange={(e) => emitChange({ ...device, centerfreq: numberOrUndefined(e.target.value) })}
            />
          </Field>
        )}
        {isRtl ? (
          <Field label={showCustomSampleRate ? "Sample rate (Hz)" : "Sample rate (MSPS)"} tooltip={DEVICE_TOOLTIPS.sampleRate}>
            {showCustomSampleRate ? (
              <input
                type="number"
                min="16001"
                className={inputClass}
                value={device.sample_rate ?? ""}
                onChange={(e) => emitChange({ ...device, sample_rate: numberOrUndefined(e.target.value) })}
              />
            ) : (
              <select
                className={inputClass}
                value={device.sample_rate === undefined ? "default" : String(device.sample_rate)}
                onChange={(e) => {
                  if (e.target.value === "custom") {
                    setForceCustomSampleRate(true);
                    return;
                  }
                  setForceCustomSampleRate(false);
                  emitChange({ ...device, sample_rate: e.target.value === "default" ? undefined : Number(e.target.value) });
                }}
              >
                <option value="default">Default (2.560)</option>
                {RTLSDR_COMMON_SAMPLE_RATES_HZ.map((hz) => (
                  <option key={hz} value={hz}>
                    {formatMsps(hz)}
                  </option>
                ))}
                <option value="custom">Custom…</option>
              </select>
            )}
          </Field>
        ) : (
          <Field label="Sample rate (Hz)" tooltip={DEVICE_TOOLTIPS.sampleRate}>
            <input
              type="number"
              min="16001"
              className={inputClass}
              placeholder="Default: 2560000"
              value={device.sample_rate ?? ""}
              onChange={(e) => emitChange({ ...device, sample_rate: numberOrUndefined(e.target.value) })}
            />
          </Field>
        )}
        <Field
          label={isMiri ? "Correction (Hz)" : "Correction (ppm)"}
          tooltip={isMiri ? DEVICE_TOOLTIPS.correctionHz : DEVICE_TOOLTIPS.correctionPpm}
        >
          <input
            type="number"
            step={isSoapy ? "any" : "1"}
            className={inputClass}
            placeholder="Default: 0"
            value={device.correction ?? ""}
            onChange={(e) => emitChange({ ...device, correction: numberOrUndefined(e.target.value) })}
          />
        </Field>
        {isRtl && <AutoPpmField device={device} onChange={emitChange} />}

        {isSoapy && (
          <>
            <Field label="Device string" tooltip={DEVICE_TOOLTIPS.deviceString}>
              <input
                className={inputClass}
                placeholder="driver=rtlsdr,serial=00000001"
                value={device.device_string ?? ""}
                onChange={(e) => emitChange({ ...device, device_string: e.target.value || undefined })}
              />
            </Field>
          </>
        )}
        <Advanced of={device} keys={ADVANCED_DEVICE} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
          <div className={responsiveGrid3}>
            {!isSoapy && (
              <Field label="Index" tooltip={DEVICE_TOOLTIPS.index}>
                <input
                  type="number"
                  className={inputClass}
                  placeholder="Default: 0"
                  value={device.index ?? ""}
                  onChange={(e) => emitChange({ ...device, index: numberOrUndefined(e.target.value) })}
                />
              </Field>
            )}
            {isRtl && <AutoPpmLimits device={device} onChange={emitChange} />}
            {isRtl && (
              <Field label="Tuner bandwidth (Hz)" tooltip={DEVICE_TOOLTIPS.tunerBandwidth}>
                <input
                  type="number"
                  min="0"
                  className={inputClass}
                  placeholder="Automatic"
                  value={device.bandwidth ?? ""}
                  onChange={(e) => emitChange({ ...device, bandwidth: numberOrUndefined(e.target.value) })}
                />
              </Field>
            )}
            <Field label="Tau (µs)" tooltip={DEVICE_TOOLTIPS.tauDevice}>
              <input
                type="number"
                className={inputClass}
                placeholder="Instance setting"
                value={device.tau ?? ""}
                onChange={(e) => emitChange({ ...device, tau: numberOrUndefined(e.target.value) })}
              />
            </Field>
            {!isScan && (
              <Field
                label="Reserve channels"
                tooltip={DEVICE_TOOLTIPS.reserveChannels}
                requires="reserve"
                hasValue={device.reserve_channels !== undefined}
              >
                <input
                  type="number"
                  min="0"
                  step="1"
                  className={inputClass}
                  placeholder="Default: 0"
                  value={device.reserve_channels ?? ""}
                  onChange={(e) => emitChange({ ...device, reserve_channels: numberOrUndefined(e.target.value) })}
                />
              </Field>
            )}
            {isRtl && (
              <Field label="Buffers" tooltip={DEVICE_TOOLTIPS.buffers}>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  placeholder={autoUsbSizing ? "Automatic" : "Default: 10"}
                  value={device.buffers ?? ""}
                  onChange={(e) => emitChange({ ...device, buffers: numberOrUndefined(e.target.value) })}
                />
              </Field>
            )}
            {isRtl && (
              <Field
                label="USB transfer size (bytes)"
                tooltip={DEVICE_TOOLTIPS.bufferSize}
                requires="usb_chunk_sizing"
                hasValue={device.buffer_size !== undefined}
              >
                <input
                  type="number"
                  min="512"
                  step="512"
                  className={inputClass}
                  placeholder="Automatic"
                  value={device.buffer_size ?? ""}
                  onChange={(e) => emitChange({ ...device, buffer_size: numberOrUndefined(e.target.value) })}
                />
              </Field>
            )}
            {isMiri && (
              <Field label="Buffers" tooltip={DEVICE_TOOLTIPS.numBuffers}>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  placeholder="Default: 10"
                  value={device.num_buffers ?? ""}
                  onChange={(e) => emitChange({ ...device, num_buffers: numberOrUndefined(e.target.value) })}
                />
              </Field>
            )}
            {isSoapy && (
              <>
                <Field label="Receive channel" tooltip={DEVICE_TOOLTIPS.channel}>
                  <input
                    type="number"
                    className={inputClass}
                    placeholder="Default: 0"
                    value={device.channel ?? ""}
                    onChange={(e) => emitChange({ ...device, channel: numberOrUndefined(e.target.value) })}
                  />
                </Field>
                <Field label="Antenna" tooltip={DEVICE_TOOLTIPS.antenna}>
                  <input
                    className={inputClass}
                    placeholder="Device default"
                    value={device.antenna ?? ""}
                    onChange={(e) => emitChange({ ...device, antenna: e.target.value || undefined })}
                  />
                </Field>
              </>
            )}
          </div>
        </Advanced>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 className="font-medium text-slate-300">Channels</h4>
          <div className="flex flex-wrap items-center gap-3">
            {!isScan && (
              <input
                type="search"
                className={`${inputClass} w-full sm:w-72 lg:w-56`}
                placeholder="Find a channel"
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value)}
              />
            )}
            {!isScan && (
              <button
                type="button"
                className={addButtonClass}
                onClick={() => emitChange({ ...device, channels: appendItem(device.channels, defaultChannel()) })}
              >
                + Add channel
              </button>
            )}
          </div>
        </div>
        {frequencyRangeSummary && <p className="text-xs text-slate-400">{frequencyRangeSummary}</p>}
        {isScan ? (
          <ScanChannelEditor
            channel={device.channels.find(isScanChannel) ?? defaultScanChannel()}
            deviceIndex={deviceIndex}
            channelIndex={0}
            onChange={handleScanChannelChange}
            pathPrefix={`${pathPrefix}.channels[0]`}
            jumpTarget={jumpTarget}
            onRevealSecret={onRevealSecret}
            channelTargets={channelTargets}
            onCopyOutputToChannel={onCopyOutputToChannel}
          />
        ) : (
          <>
            {channelFilter.trim() !== "" && (
              <p className="text-xs text-slate-400">
                Showing {visibleChannels.length} of {indexedChannels.length} channels.
              </p>
            )}
            <DndContext sensors={dragSensors} collisionDetection={closestCenter} onDragEnd={handleChannelDragEnd}>
              <SortableContext items={visibleChannels.map(({ channel, i }) => uiKeyOf(channel, i))} strategy={verticalListSortingStrategy}>
                {visibleChannels.map(({ channel, i }) => (
                  <SortableChannelRow key={uiKeyOf(channel, i)} id={uiKeyOf(channel, i)}>
                    <ChannelEditor
                      channel={channel}
                      autoPpm={device.auto_ppm !== undefined}
                      deviceIndex={deviceIndex}
                      channelIndex={i}
                      highlighted={justDuplicatedKey !== null && uiKeyOf(channel, i) === justDuplicatedKey}
                      onChange={handleChannelChange}
                      onRemove={handleChannelRemove}
                      onDuplicate={handleChannelDuplicate}
                      pathPrefix={`${pathPrefix}.channels[${i}]`}
                      jumpTarget={jumpTarget}
                      onRevealSecret={onRevealSecret}
                      channelTargets={channelTargets}
                      onCopyOutputToChannel={onCopyOutputToChannel}
                    />
                  </SortableChannelRow>
                ))}
              </SortableContext>
            </DndContext>
          </>
        )}
      </div>
    </Collapsible>
  );
});
