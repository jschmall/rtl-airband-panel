import { memo, useCallback, useEffect, useRef, useState } from "react";
import type {
  BroadcastifyCallsOutput,
  FileOutput,
  IcecastOutput,
  MixerOutput,
  MixerRemoteOutput,
  Output,
  PulseOutput,
  RawFileOutput,
  RdioScannerConfig,
  UdpStreamOutput,
} from "../types/config.js";
import { Advanced } from "./Advanced.js";
import { StateSelect } from "./StateSelect.js";
import { BoolField, Field } from "./Field.js";
import { useForkFeature } from "../state/AirbandBuildContext.js";
import { Collapsible } from "./Collapsible.js";
import { OffBadge, RowActions } from "./RowActions.js";
import { addButtonClass, inputClass, nestedCardClass, removeButtonClass, responsiveGrid2 } from "./styles.js";
import { useCompact } from "../lib/use-media.js";
import { PasswordInput } from "./PasswordInput.js";
import { numberOrUndefined } from "../lib/number-utils.js";
import { OUTPUT_TOOLTIPS } from "../lib/config-descriptions.js";
import {
  defaultBroadcastifyCallsOutput,
  defaultFileOutput,
  defaultIcecastOutput,
  defaultMixerOutput,
  defaultMixerRemoteOutput,
  defaultPulseOutput,
  defaultRawFileOutput,
  defaultRdioScannerConfig,
  defaultUdpStreamOutput,
} from "../lib/defaults.js";
import { pathStartsWith } from "../lib/validation-path.js";
import { uiKeyOf, withSameUiKey } from "../lib/keys.js";
import type { ChannelTarget } from "../lib/channel-targets.js";

interface OutputEditorProps {
  output: Output;
  outputIndex: number;
  onChange: (key: string | number, next: Output) => void;
  onRemove: (key: string | number) => void;
  onDuplicate: (key: string | number) => void;
  /** Types that rtl_airband refuses here, such as "mixer" in a mixer. A type already in the config stays in the list. */
  excludeTypes?: readonly Output["type"][];
  pathPrefix: string;
  jumpTarget?: { path: string; nonce: number } | null;
  /** Resolves a "$.devices[0]....password"-style path to its real value -- see PasswordInput. */
  onRevealSecret?: (fieldPath: string) => Promise<string>;
  /** Channels this output could be copied onto; omitted/empty hides "Copy to channel…" entirely. */
  channelTargets?: ChannelTarget[];
  onCopyOutputToChannel?: (output: Output, target: ChannelTarget) => void;
}

function channelTargetKey(target: ChannelTarget): string {
  return `${target.deviceIndex}-${target.channelIndex}`;
}

const OUTPUT_TYPE_DEFAULTS: Record<Output["type"], () => Output> = {
  pulse: defaultPulseOutput,
  file: defaultFileOutput,
  rawfile: defaultRawFileOutput,
  icecast: defaultIcecastOutput,
  udp_stream: defaultUdpStreamOutput,
  mixer: defaultMixerOutput,
  mixer_remote: defaultMixerRemoteOutput,
  broadcastify_calls: defaultBroadcastifyCallsOutput,
};

const ADVANCED_PULSE = ["server", "name", "stream_name"] as const;

const ADVANCED_FILE = ["min_rx_seconds", "split_tx_drop_shorter_than", "post_write_script"] as const;

const ADVANCED_RDIO = ["system_id", "system_label", "talkgroup_label", "talkgroup_tag", "talkgroup_group", "source_id", "timeout_ms", "max_retries"] as const;

const ADVANCED_CALLS = ["bitrate", "min_call_seconds", "max_call_seconds", "max_idle_seconds", "post_timeout_ms", "put_timeout_ms", "endpoint"] as const;

const ADVANCED_ICECAST = ["genre", "description", "tls"] as const;

/** Where the output is in the config, for the advanced settings to open on a jump. */
interface Jumpable {
  pathPrefix: string;
  jumpTarget?: { path: string; nonce: number } | null;
}

export const OutputEditor = memo(function OutputEditor({
  output,
  outputIndex,
  onChange,
  onRemove,
  onDuplicate,
  excludeTypes = [],
  pathPrefix,
  jumpTarget,
  onRevealSecret,
  channelTargets,
  onCopyOutputToChannel,
}: OutputEditorProps) {
  const outputKey = uiKeyOf(output, outputIndex);
  const emitChange = useCallback((next: Output) => onChange(outputKey, next), [onChange, outputKey]);
  const mixerRemoteOk = useForkFeature("mixer_remote");
  const callsOk = useForkFeature("broadcastify_calls");
  const canSelect = (type: Output["type"]) => output.type === type || !excludeTypes.includes(type);
  const openSignal = jumpTarget && pathStartsWith(jumpTarget.path, pathPrefix) ? jumpTarget.nonce : undefined;
  const revealField = onRevealSecret ? (suffix: string) => () => onRevealSecret(`${pathPrefix}.${suffix}`) : undefined;
  const jump = { pathPrefix, jumpTarget };
  const hasCopyTargets = channelTargets !== undefined && channelTargets.length > 0;
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyTargetKey, setCopyTargetKey] = useState<string>(() => (channelTargets?.[0] ? channelTargetKey(channelTargets[0]) : ""));
  const copyActionsRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const compact = useCompact();
  // "Copy to channel…" is in the ⋯ menu, gone once that closes.
  const focusCopyTrigger = () => menuRef.current?.focus();

  // Standard popover conventions: Escape closes and returns
  // focus to the trigger (otherwise a keyboard user closing this loses their place),
  // and clicking anywhere outside this output's own action row closes it too.
  useEffect(() => {
    if (!copyOpen) return;
    function onClickOutside(e: MouseEvent) {
      if (copyActionsRef.current && !copyActionsRef.current.contains(e.target as Node)) setCopyOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setCopyOpen(false);
      focusCopyTrigger();
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [copyOpen]);
  // Remembers the last-edited values for each output type the user has visited in this
  // editing session, so switching the type dropdown away and back restores what was there
  // instead of resetting to defaults. Session-only (a ref, not part of the saved config) —
  // it doesn't survive a page reload, and nothing here is written to the .conf.
  const lastByType = useRef<Partial<Record<Output["type"], Output>>>({});
  useEffect(() => {
    lastByType.current[output.type] = output;
  }, [output]);

  const handleTypeChange = (nextType: Output["type"]) => {
    const next = lastByType.current[nextType] ?? OUTPUT_TYPE_DEFAULTS[nextType]();
    // Keep this slot's own identity key -- otherwise the list above re-keys it to
    // whatever key `next` happens to carry, React remounts this component fresh,
    // and the very `lastByType` cache this line reads from resets to empty.
    emitChange(withSameUiKey(next, output));
  };

  function handleOpenCopy() {
    // Re-anchor the selection to the current first target every time the row opens,
    // rather than trusting whatever was selected last time -- channelTargets can
    // shift (channels added/removed elsewhere) while this card sat collapsed.
    if (channelTargets?.[0]) setCopyTargetKey(channelTargetKey(channelTargets[0]));
    setCopyOpen(true);
  }

  function handleConfirmCopy() {
    const target = channelTargets?.find((t) => channelTargetKey(t) === copyTargetKey);
    if (target && onCopyOutputToChannel) onCopyOutputToChannel(output, target);
    setCopyOpen(false);
    focusCopyTrigger();
  }

  function handleCancelCopy() {
    setCopyOpen(false);
    focusCopyTrigger();
  }

  return (
    <Collapsible
      openSignal={openSignal}
      className={`${nestedCardClass} bg-slate-700`}
      titleClassName="text-sm font-medium text-slate-200"
      title={
        <>
          Output: {output.type}
          <OffBadge item={output} />
        </>
      }
      headerActions={
        // "contents": the copy row below is then its own full-width line under the header.
        <div ref={copyActionsRef} className={compact ? "contents" : "flex flex-col gap-2"}>
          <RowActions
            label={`${output.type} output`}
            triggerRef={menuRef}
            inline={<StateSelect item={output} onChange={emitChange} label={`${output.type} output`} tooltip={OUTPUT_TOOLTIPS.disable} />}
          >
            <button type="button" onClick={() => onDuplicate(outputKey)} className={addButtonClass}>
              Duplicate output
            </button>
            {hasCopyTargets && (
              <button
                type="button"
                onClick={copyOpen ? handleCancelCopy : handleOpenCopy}
                aria-haspopup="true"
                aria-expanded={copyOpen}
                className={addButtonClass}
              >
                Copy to channel…
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Remove the ${output.type} output?`)) onRemove(outputKey);
              }}
              className={removeButtonClass}
            >
              Remove output
            </button>
          </RowActions>
          {copyOpen && hasCopyTargets && (
            <div role="group" aria-label="Copy this output to another channel" className="flex basis-full flex-wrap items-center gap-x-3 gap-y-1 lg:basis-auto lg:gap-2">
              <select aria-label="Channel that gets the copy" className={`${inputClass} w-full lg:w-64`} value={copyTargetKey} onChange={(e) => setCopyTargetKey(e.target.value)}>
                {channelTargets.map((target) => (
                  <option key={channelTargetKey(target)} value={channelTargetKey(target)}>
                    {target.label}
                  </option>
                ))}
              </select>
              <button type="button" onClick={handleConfirmCopy} className={addButtonClass}>
                Copy
              </button>
              <button type="button" onClick={handleCancelCopy} className="text-sm text-slate-400 hover:text-slate-300">
                Cancel
              </button>
            </div>
          )}
        </div>
      }
    >
      <div className={responsiveGrid2}>
        <Field label="Output type">
          <select className={inputClass} value={output.type} onChange={(e) => handleTypeChange(e.target.value as Output["type"])}>
            <option value="pulse">pulse</option>
            <option value="file">file</option>
            <option value="rawfile">rawfile</option>
            <option value="icecast">icecast</option>
            <option value="udp_stream">udp_stream</option>
            {canSelect("mixer") && <option value="mixer">mixer</option>}
            <option value="mixer_remote" disabled={!mixerRemoteOk && output.type !== "mixer_remote"}>
              {mixerRemoteOk ? "mixer_remote" : "mixer_remote (not available)"}
            </option>
            {canSelect("broadcastify_calls") && (
              <option value="broadcastify_calls" disabled={!callsOk && output.type !== "broadcastify_calls"}>
                {callsOk ? "broadcastify_calls" : "broadcastify_calls (not available)"}
              </option>
            )}
          </select>
        </Field>
      </div>

      {output.type === "pulse" && <PulseFields output={output} onChange={emitChange} {...jump} />}
      {output.type === "file" && <FileFields output={output} onChange={emitChange} {...jump} onRevealApiKey={revealField?.("rdio_scanner.api_key")} />}
      {output.type === "rawfile" && <RawFileFields output={output} onChange={emitChange} />}
      {output.type === "icecast" && <IcecastFields output={output} onChange={emitChange} {...jump} onRevealPassword={revealField?.("password")} />}
      {output.type === "udp_stream" && <UdpStreamFields output={output} onChange={emitChange} />}
      {output.type === "mixer" && <MixerFields output={output} onChange={emitChange} />}
      {output.type === "mixer_remote" && <MixerRemoteFields output={output} onChange={emitChange} />}
      {output.type === "broadcastify_calls" && (
        <BroadcastifyCallsFields output={output} onChange={emitChange} {...jump} onRevealApiKey={revealField?.("api_key")} />
      )}
    </Collapsible>
  );
});

function PulseFields({ output, onChange, pathPrefix, jumpTarget }: { output: PulseOutput; onChange: (o: Output) => void } & Jumpable) {
  return (
    <div className={responsiveGrid2}>
      <Field label="Sink" tooltip={OUTPUT_TOOLTIPS.pulseSink}>
        <input
          className={inputClass}
          placeholder="PulseAudio default"
          value={output.sink ?? ""}
          onChange={(e) => onChange({ ...output, sink: e.target.value || undefined })}
        />
      </Field>
      <BoolField label="Send audio continuously" tooltip={OUTPUT_TOOLTIPS.continuous} checked={output.continuous} onChange={(v) => onChange({ ...output, continuous: v })} />
      <Advanced of={output} keys={ADVANCED_PULSE} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
        <div className={responsiveGrid2}>
          <Field label="Server" tooltip={OUTPUT_TOOLTIPS.pulseServer}>
            <input
              className={inputClass}
              placeholder="PulseAudio default"
              value={output.server ?? ""}
              onChange={(e) => onChange({ ...output, server: e.target.value || undefined })}
            />
          </Field>
          <Field label="Application name" tooltip={OUTPUT_TOOLTIPS.pulseName}>
            <input
              className={inputClass}
              placeholder="Default: rtl_airband"
              value={output.name ?? ""}
              onChange={(e) => onChange({ ...output, name: e.target.value || undefined })}
            />
          </Field>
          <Field label="Stream name" tooltip={OUTPUT_TOOLTIPS.streamName}>
            <input
              className={inputClass}
              placeholder="Automatic"
              value={output.stream_name ?? ""}
              onChange={(e) => onChange({ ...output, stream_name: e.target.value || undefined })}
            />
          </Field>
        </div>
      </Advanced>
    </div>
  );
}

/** Fields shared by FileOutput and RawFileOutput, which are identical apart from
 *  min_rx_seconds/post_write_script/rdio_scanner, which only FileOutput has. */
interface FileLikeOutput {
  directory: string;
  filename_template: string;
  continuous?: boolean;
  split_on_transmission?: boolean;
  include_freq?: boolean;
  append?: boolean;
  dated_subdirectories?: boolean;
  split_tx_drop_shorter_than?: number;
}

/** split_tx_drop_shorter_than, shared by FileOutput and RawFileOutput (upstream #580; fork v6.7.0+). */
function SplitDropField<T extends FileLikeOutput>({ output, onChange }: { output: T; onChange: (o: T) => void }) {
  return (
    <Field label="Shortest recording to keep (s)" tooltip={OUTPUT_TOOLTIPS.splitTxDropShorterThan}>
      <input
        type="number"
        min="0"
        step="0.1"
        className={inputClass}
        placeholder="Default: 0"
        value={output.split_tx_drop_shorter_than ?? ""}
        onChange={(e) => onChange({ ...output, split_tx_drop_shorter_than: numberOrUndefined(e.target.value) })}
      />
    </Field>
  );
}

/** Directory/filename_template text fields, shared by FileOutput and RawFileOutput. */
function FileLikeTextFields<T extends FileLikeOutput>({ output, onChange }: { output: T; onChange: (o: T) => void }) {
  return (
    <>
      <Field label="Directory" tooltip={OUTPUT_TOOLTIPS.fileDirectory}>
        <input className={inputClass} value={output.directory} onChange={(e) => onChange({ ...output, directory: e.target.value })} />
      </Field>
      <Field label="File name" tooltip={OUTPUT_TOOLTIPS.filenameTemplate}>
        <input
          className={inputClass}
          value={output.filename_template}
          onChange={(e) => onChange({ ...output, filename_template: e.target.value })}
        />
      </Field>
    </>
  );
}

/** Boolean fields shared by FileOutput and RawFileOutput. Kept separate from the text
 *  fields above so callers can insert their own text fields (e.g. FileOutput's
 *  min_rx_seconds/post_write_script) before all the checkboxes, instead of in between them. */
function FileLikeCheckboxFields<T extends FileLikeOutput>({ output, onChange }: { output: T; onChange: (o: T) => void }) {
  return (
    <>
      <BoolField label="Send audio continuously" tooltip={OUTPUT_TOOLTIPS.continuous} checked={output.continuous} onChange={(v) => onChange({ ...output, continuous: v })} />
      <BoolField
        label="New file for each transmission"
        tooltip={OUTPUT_TOOLTIPS.splitOnTransmission}
        checked={output.split_on_transmission}
        onChange={(v) => onChange({ ...output, split_on_transmission: v })}
      />
      <BoolField label="Frequency in the file name" tooltip={OUTPUT_TOOLTIPS.includeFreq} checked={output.include_freq} onChange={(v) => onChange({ ...output, include_freq: v })} />
      <BoolField label="Add to a file that exists" tooltip={OUTPUT_TOOLTIPS.append} checked={output.append} onChange={(v) => onChange({ ...output, append: v })} />
      <BoolField
        label="Folder for each date"
        tooltip={OUTPUT_TOOLTIPS.datedSubdirectories}
        checked={output.dated_subdirectories}
        onChange={(v) => onChange({ ...output, dated_subdirectories: v })}
      />
    </>
  );
}

function FileFields({
  output,
  onChange,
  onRevealApiKey,
  pathPrefix,
  jumpTarget,
}: {
  output: FileOutput;
  onChange: (o: Output) => void;
  onRevealApiKey?: () => Promise<string>;
} & Jumpable) {
  return (
    <div className={responsiveGrid2}>
      <FileLikeTextFields output={output} onChange={onChange} />
      <FileLikeCheckboxFields output={output} onChange={onChange} />
      <Advanced of={output} keys={ADVANCED_FILE} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
        <div className={responsiveGrid2}>
          <Field
            label="Shortest transmission to keep (s)"
            tooltip={OUTPUT_TOOLTIPS.minRxSeconds}
            requires="post_write_script"
            hasValue={output.min_rx_seconds !== undefined}
          >
            <input
              type="number"
              step="0.1"
              className={inputClass}
              value={output.min_rx_seconds ?? ""}
              onChange={(e) => onChange({ ...output, min_rx_seconds: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <SplitDropField output={output} onChange={onChange} />
          <Field
            label="Script after each file"
            tooltip={OUTPUT_TOOLTIPS.postWriteScript}
            requires="post_write_script"
            hasValue={output.post_write_script !== undefined}
          >
            <input
              className={inputClass}
              value={output.post_write_script ?? ""}
              onChange={(e) => onChange({ ...output, post_write_script: e.target.value || undefined })}
            />
          </Field>
        </div>
      </Advanced>
      <div className="col-span-full space-y-2 border-t border-slate-500 pt-1 lg:rounded lg:border lg:border-slate-600 lg:bg-slate-800 lg:p-3">
        <BoolField
          label="Upload to rdio-scanner"
          tooltip={OUTPUT_TOOLTIPS.rdioScannerEnabled}
          requires="rdio_scanner"
          checked={output.rdio_scanner !== undefined && !output.rdio_scanner.disable}
          onChange={(v) =>
            onChange({
              ...output,
              // Keep previously entered field values around (rather than discarding
              // the whole block) when unchecked — only the disable flag changes, which
              // omits the block from the serialized .conf without losing the form data.
              rdio_scanner: output.rdio_scanner ? { ...output.rdio_scanner, disable: !v } : v ? defaultRdioScannerConfig() : undefined,
            })
          }
        />
        {output.rdio_scanner !== undefined && (
          <RdioScannerFields
            config={output.rdio_scanner}
            onChange={(rdio_scanner) => onChange({ ...output, rdio_scanner })}
            onRevealApiKey={onRevealApiKey}
            pathPrefix={pathPrefix}
            jumpTarget={jumpTarget}
          />
        )}
      </div>
    </div>
  );
}

function RdioScannerFields({
  config,
  onChange,
  onRevealApiKey,
  pathPrefix,
  jumpTarget,
}: {
  config: RdioScannerConfig;
  onChange: (c: RdioScannerConfig) => void;
  onRevealApiKey?: () => Promise<string>;
} & Jumpable) {
  return (
    <div className={responsiveGrid2}>
      <Field label="Server" tooltip={OUTPUT_TOOLTIPS.rdioScannerServer}>
        <input className={inputClass} value={config.server} onChange={(e) => onChange({ ...config, server: e.target.value })} />
      </Field>
      <Field label="Port" tooltip={OUTPUT_TOOLTIPS.rdioScannerPort}>
        <input
          type="number"
          className={inputClass}
          value={config.port}
          onChange={(e) => onChange({ ...config, port: Number(e.target.value) })}
        />
      </Field>
      <Field label="API key" tooltip={OUTPUT_TOOLTIPS.rdioScannerApiKey}>
        <PasswordInput value={config.api_key} onChange={(v) => onChange({ ...config, api_key: v })} onReveal={onRevealApiKey} />
      </Field>
      <Field label="Talkgroup ID" tooltip={OUTPUT_TOOLTIPS.rdioScannerTalkgroupId}>
        <input
          type="number"
          className={inputClass}
          value={config.talkgroup_id || ""}
          onChange={(e) => onChange({ ...config, talkgroup_id: e.target.value === "" ? 0 : Number(e.target.value) })}
        />
      </Field>
      <BoolField
        label="Use TLS"
        tooltip={OUTPUT_TOOLTIPS.rdioScannerUseTls}
        checked={config.use_tls}
        onChange={(v) => onChange({ ...config, use_tls: v })}
      />
      <BoolField
        label="Delete the file after the upload"
        tooltip={OUTPUT_TOOLTIPS.rdioScannerDeleteAfterUpload}
        checked={config.delete_after_upload}
        onChange={(v) => onChange({ ...config, delete_after_upload: v })}
      />
      <Advanced of={config} keys={ADVANCED_RDIO} pathPrefix={`${pathPrefix}.rdio_scanner`} jumpTarget={jumpTarget}>
        <div className={responsiveGrid2}>
          <Field label="System ID" tooltip={OUTPUT_TOOLTIPS.rdioScannerSystemId}>
            <input
              type="number"
              className={inputClass}
              value={config.system_id ?? ""}
              onChange={(e) => onChange({ ...config, system_id: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="System label" tooltip={OUTPUT_TOOLTIPS.rdioScannerSystemLabel}>
            <input
              className={inputClass}
              value={config.system_label ?? ""}
              onChange={(e) => onChange({ ...config, system_label: e.target.value || undefined })}
            />
          </Field>
          <Field label="Talkgroup label" tooltip={OUTPUT_TOOLTIPS.rdioScannerTalkgroupLabel}>
            <input
              className={inputClass}
              value={config.talkgroup_label ?? ""}
              onChange={(e) => onChange({ ...config, talkgroup_label: e.target.value || undefined })}
            />
          </Field>
          <Field label="Talkgroup tag" tooltip={OUTPUT_TOOLTIPS.rdioScannerTalkgroupTag}>
            <input
              className={inputClass}
              value={config.talkgroup_tag ?? ""}
              onChange={(e) => onChange({ ...config, talkgroup_tag: e.target.value || undefined })}
            />
          </Field>
          <Field label="Talkgroup group" tooltip={OUTPUT_TOOLTIPS.rdioScannerTalkgroupGroup}>
            <input
              className={inputClass}
              value={config.talkgroup_group ?? ""}
              onChange={(e) => onChange({ ...config, talkgroup_group: e.target.value || undefined })}
            />
          </Field>
          <Field label="Source ID" tooltip={OUTPUT_TOOLTIPS.rdioScannerSourceId}>
            <input
              type="number"
              className={inputClass}
              placeholder="Default: 0"
              value={config.source_id ?? ""}
              onChange={(e) => onChange({ ...config, source_id: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="Timeout (ms)" tooltip={OUTPUT_TOOLTIPS.rdioScannerTimeoutMs}>
            <input
              type="number"
              className={inputClass}
              placeholder="Default: 5000"
              value={config.timeout_ms ?? ""}
              onChange={(e) => onChange({ ...config, timeout_ms: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="Maximum number of retries" tooltip={OUTPUT_TOOLTIPS.rdioScannerMaxRetries}>
            <input
              type="number"
              className={inputClass}
              placeholder="Default: 2"
              value={config.max_retries ?? ""}
              onChange={(e) => onChange({ ...config, max_retries: numberOrUndefined(e.target.value) })}
            />
          </Field>
        </div>
      </Advanced>
    </div>
  );
}

function RawFileFields({ output, onChange }: { output: RawFileOutput; onChange: (o: Output) => void }) {
  return (
    <div className={responsiveGrid2}>
      <FileLikeTextFields output={output} onChange={onChange} />
      <SplitDropField output={output} onChange={onChange} />
      <FileLikeCheckboxFields output={output} onChange={onChange} />
    </div>
  );
}

const TLS_OPTIONS = ["", "auto", "auto_no_plain", "transport", "upgrade", "disabled"] as const;
const UDP_BIT_DEPTH_OPTIONS = ["", "32", "16", "8"] as const;

function IcecastFields({
  output,
  onChange,
  onRevealPassword,
  pathPrefix,
  jumpTarget,
}: {
  output: IcecastOutput;
  onChange: (o: Output) => void;
  onRevealPassword?: () => Promise<string>;
} & Jumpable) {
  return (
    <div className={responsiveGrid2}>
      <Field label="Server" tooltip={OUTPUT_TOOLTIPS.icecastServer}>
        <input className={inputClass} value={output.server} onChange={(e) => onChange({ ...output, server: e.target.value })} />
      </Field>
      <Field label="Port" tooltip={OUTPUT_TOOLTIPS.port}>
        <input
          type="number"
          className={inputClass}
          value={output.port}
          onChange={(e) => onChange({ ...output, port: Number(e.target.value) })}
        />
      </Field>
      <Field label="Mountpoint" tooltip={OUTPUT_TOOLTIPS.mountpoint}>
        <input
          className={inputClass}
          value={output.mountpoint}
          onChange={(e) => onChange({ ...output, mountpoint: e.target.value })}
        />
      </Field>
      <Field label="Username" tooltip={OUTPUT_TOOLTIPS.username}>
        <input className={inputClass} value={output.username} onChange={(e) => onChange({ ...output, username: e.target.value })} />
      </Field>
      <Field label="Password" tooltip={OUTPUT_TOOLTIPS.password}>
        <PasswordInput value={output.password} onChange={(v) => onChange({ ...output, password: v })} onReveal={onRevealPassword} />
      </Field>
      <Field label="Stream name" tooltip={OUTPUT_TOOLTIPS.icecastName}>
        <input
          className={inputClass}
          value={output.name ?? ""}
          onChange={(e) => onChange({ ...output, name: e.target.value || undefined })}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-x-3">
        <BoolField
          label="Show the channel label as the title"
          tooltip={OUTPUT_TOOLTIPS.sendTxTags}
          requires="send_tx_tags"
          checked={output.send_tx_tags}
          onChange={(v) => onChange({ ...output, send_tx_tags: v })}
        />
        <BoolField
          label="Show the scan frequency as the title"
          tooltip={OUTPUT_TOOLTIPS.sendScanFreqTags}
          checked={output.send_scan_freq_tags}
          onChange={(v) => onChange({ ...output, send_scan_freq_tags: v })}
        />
      </div>
      {/* Shown while it means something, or while it has a value that can be cleared. */}
      {(output.send_tx_tags || output.tx_tag_idle_text !== undefined) && (
        <Field
          label="Title between transmissions"
          tooltip={OUTPUT_TOOLTIPS.txTagIdleText}
          requires="tx_tag_idle_text"
          hasValue={output.tx_tag_idle_text !== undefined}
        >
          <input
            className={inputClass}
            placeholder="Empty"
            value={output.tx_tag_idle_text ?? ""}
            onChange={(e) => onChange({ ...output, tx_tag_idle_text: e.target.value || undefined })}
          />
        </Field>
      )}
      <Advanced of={output} keys={ADVANCED_ICECAST} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
        <div className={responsiveGrid2}>
          <Field label="Genre" tooltip={OUTPUT_TOOLTIPS.genre}>
            <input
              className={inputClass}
              value={output.genre ?? ""}
              onChange={(e) => onChange({ ...output, genre: e.target.value || undefined })}
            />
          </Field>
          <Field label="Description" tooltip={OUTPUT_TOOLTIPS.description}>
            <input
              className={inputClass}
              value={output.description ?? ""}
              onChange={(e) => onChange({ ...output, description: e.target.value || undefined })}
            />
          </Field>
          <Field label="TLS" tooltip={OUTPUT_TOOLTIPS.tls}>
            <select
              className={inputClass}
              value={output.tls ?? ""}
              onChange={(e) =>
                onChange({ ...output, tls: (e.target.value || undefined) as IcecastOutput["tls"] })
              }
            >
              {TLS_OPTIONS.map((mode) => (
                <option key={mode} value={mode}>
                  {mode === "" ? "Default (disabled)" : mode}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Advanced>
    </div>
  );
}

function UdpStreamFields({ output, onChange }: { output: UdpStreamOutput; onChange: (o: Output) => void }) {
  return (
    <div className={responsiveGrid2}>
      <Field label="Destination address" tooltip={OUTPUT_TOOLTIPS.destAddress}>
        <input
          className={inputClass}
          value={output.dest_address}
          onChange={(e) => onChange({ ...output, dest_address: e.target.value })}
        />
      </Field>
      <Field label="Destination port" tooltip={OUTPUT_TOOLTIPS.destPort}>
        <input
          className={inputClass}
          value={output.dest_port}
          onChange={(e) => onChange({ ...output, dest_port: e.target.value })}
        />
      </Field>
      <Field label="Bit depth" tooltip={OUTPUT_TOOLTIPS.bitDepth} requires="fork" hasValue={output.bit_depth != null}>
        <select
          className={inputClass}
          value={output.bit_depth != null ? String(output.bit_depth) : ""}
          onChange={(e) =>
            onChange({ ...output, bit_depth: (e.target.value ? Number(e.target.value) : undefined) as UdpStreamOutput["bit_depth"] })
          }
        >
          {UDP_BIT_DEPTH_OPTIONS.map((depth) => (
            <option key={depth} value={depth}>
              {depth === "" ? "Default (32-bit)" : `${depth}-bit`}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Sample rate (Hz)" tooltip={OUTPUT_TOOLTIPS.sampleRate}>
        <input
          type="number"
          min="1"
          className={inputClass}
          placeholder="Device setting"
          value={output.sample_rate ?? ""}
          onChange={(e) => onChange({ ...output, sample_rate: numberOrUndefined(e.target.value) })}
        />
      </Field>
      <BoolField label="Send audio continuously" tooltip={OUTPUT_TOOLTIPS.continuous} checked={output.continuous} onChange={(v) => onChange({ ...output, continuous: v })} />
    </div>
  );
}

function MixerFields({ output, onChange }: { output: MixerOutput; onChange: (o: Output) => void }) {
  return (
    <div className={responsiveGrid2}>
      <Field label="Mixer name" tooltip={OUTPUT_TOOLTIPS.mixerName}>
        <input className={inputClass} value={output.name} onChange={(e) => onChange({ ...output, name: e.target.value })} />
      </Field>
      <Field label="Ampfactor" tooltip={OUTPUT_TOOLTIPS.mixerAmpfactor}>
        <input
          type="number"
          step="0.1"
          className={inputClass}
          placeholder="Default: 1.0"
          value={output.ampfactor ?? ""}
          onChange={(e) => onChange({ ...output, ampfactor: numberOrUndefined(e.target.value) })}
        />
      </Field>
      <Field label="Balance" tooltip={OUTPUT_TOOLTIPS.balance}>
        <input
          type="number"
          step="0.1"
          min="-1"
          max="1"
          className={inputClass}
          placeholder="Default: 0.0"
          value={output.balance ?? ""}
          onChange={(e) => onChange({ ...output, balance: numberOrUndefined(e.target.value) })}
        />
      </Field>
    </div>
  );
}

function MixerRemoteFields({ output, onChange }: { output: MixerRemoteOutput; onChange: (o: Output) => void }) {
  return (
    <div className={responsiveGrid2}>
      <Field label="Destination socket path" tooltip={OUTPUT_TOOLTIPS.mixerRemoteDestPath}>
        <input className={inputClass} value={output.dest_path} onChange={(e) => onChange({ ...output, dest_path: e.target.value })} />
      </Field>
      <Field label="Stream ID" tooltip={OUTPUT_TOOLTIPS.mixerRemoteStreamId}>
        <input
          type="number"
          min="0"
          step="1"
          className={inputClass}
          value={output.stream_id}
          onChange={(e) => onChange({ ...output, stream_id: e.target.value === "" ? 0 : Number(e.target.value) })}
        />
      </Field>
    </div>
  );
}

function BroadcastifyCallsFields({
  output,
  onChange,
  onRevealApiKey,
  pathPrefix,
  jumpTarget,
}: {
  output: BroadcastifyCallsOutput;
  onChange: (o: Output) => void;
  onRevealApiKey?: () => Promise<string>;
} & Jumpable) {
  return (
    <div className={responsiveGrid2}>
      <Field label="System ID" tooltip={OUTPUT_TOOLTIPS.callsSystemId}>
        <input
          type="number"
          min="1"
          className={inputClass}
          value={output.system_id || ""}
          onChange={(e) => onChange({ ...output, system_id: Number(e.target.value) })}
        />
      </Field>
      <Field label="API key" tooltip={OUTPUT_TOOLTIPS.callsApiKey}>
        <PasswordInput value={output.api_key} onChange={(v) => onChange({ ...output, api_key: v })} onReveal={onRevealApiKey} />
      </Field>
      <Field label="Slot" tooltip={OUTPUT_TOOLTIPS.callsSlot}>
        <input
          type="number"
          min="1"
          className={inputClass}
          value={output.slot || ""}
          onChange={(e) => onChange({ ...output, slot: Number(e.target.value) })}
        />
      </Field>
      <Advanced of={output} keys={ADVANCED_CALLS} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
        <div className={responsiveGrid2}>
          <Field label="Bit rate" tooltip={OUTPUT_TOOLTIPS.callsBitrate}>
            <select
              className={inputClass}
              value={output.bitrate ?? ""}
              onChange={(e) => onChange({ ...output, bitrate: numberOrUndefined(e.target.value) })}
            >
              <option value="">Default (32 kb/s)</option>
              <option value="32">32 kb/s</option>
              <option value="16">16 kb/s</option>
              {/* So that a value rtl_airband refuses shows as it is. */}
              {output.bitrate !== undefined && ![16, 32].includes(output.bitrate) && <option value={output.bitrate}>{output.bitrate} kb/s</option>}
            </select>
          </Field>
          <Field label="Shortest call to send (s)" tooltip={OUTPUT_TOOLTIPS.callsMinSeconds}>
            <input
              type="number"
              step="0.1"
              min="0"
              className={inputClass}
              placeholder="Default: 0"
              value={output.min_call_seconds ?? ""}
              onChange={(e) => onChange({ ...output, min_call_seconds: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="Longest call (s)" tooltip={OUTPUT_TOOLTIPS.callsMaxSeconds}>
            <input
              type="number"
              className={inputClass}
              placeholder="Default: 600"
              value={output.max_call_seconds ?? ""}
              onChange={(e) => onChange({ ...output, max_call_seconds: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="Silence that ends a call (s)" tooltip={OUTPUT_TOOLTIPS.callsMaxIdleSeconds}>
            <input
              type="number"
              step="0.1"
              min="0"
              className={inputClass}
              placeholder="Default: 0.5"
              value={output.max_idle_seconds ?? ""}
              onChange={(e) => onChange({ ...output, max_idle_seconds: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="Registration timeout (ms)" tooltip={OUTPUT_TOOLTIPS.callsPostTimeoutMs}>
            <input
              type="number"
              className={inputClass}
              placeholder="Default: 5000"
              value={output.post_timeout_ms ?? ""}
              onChange={(e) => onChange({ ...output, post_timeout_ms: numberOrUndefined(e.target.value) })}
            />
          </Field>
          <Field label="Audio timeout (ms)" tooltip={OUTPUT_TOOLTIPS.callsPutTimeoutMs}>
            <input
              type="number"
              className={inputClass}
              placeholder="Default: 30000"
              value={output.put_timeout_ms ?? ""}
              onChange={(e) => onChange({ ...output, put_timeout_ms: numberOrUndefined(e.target.value) })}
            />
          </Field>
          {/* Only for tests, so it shows only while it has a value that can be cleared. */}
          {output.endpoint !== undefined && (
            <Field label="Service address" tooltip={OUTPUT_TOOLTIPS.callsEndpoint}>
              <input
                className={inputClass}
                value={output.endpoint}
                onChange={(e) => onChange({ ...output, endpoint: e.target.value || undefined })}
              />
            </Field>
          )}
        </div>
      </Advanced>
    </div>
  );
}
