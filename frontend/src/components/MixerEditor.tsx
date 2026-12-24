import { memo, useCallback, useRef } from "react";
import type { Mixer, MixerRemoteInput, Output } from "../types/config.js";
import { Advanced } from "./Advanced.js";
import { StateSelect } from "./StateSelect.js";
import { Field, NeedsFork } from "./Field.js";
import { useForkFeature } from "../state/AirbandBuildContext.js";
import { Collapsible } from "./Collapsible.js";
import { OutputEditor } from "./OutputEditor.js";
import { OffBadge, RowActions } from "./RowActions.js";
import { addButtonClass, inputClass, removeButtonClass, responsiveGrid2, responsiveGrid3, nestedCardClass, sectionCardClass } from "./styles.js";
import { appendItem, duplicateAt, removeAt, updateAt } from "../lib/array-utils.js";
import { defaultIcecastOutput, defaultMixerRemoteInput } from "../lib/defaults.js";
import { numberOrUndefined } from "../lib/number-utils.js";
import { MIXER_TOOLTIPS } from "../lib/config-descriptions.js";
import { cloneWithNewUiKeys, uiKeyOf } from "../lib/keys.js";
import { pathStartsWith } from "../lib/validation-path.js";
import type { ChannelTarget } from "../lib/channel-targets.js";

const ADVANCED_MIXER = ["highpass", "lowpass", "reserve_inputs"] as const;

/** rtl_airband refuses these outputs on a mixer. */
const NOT_IN_MIXER = ["mixer", "broadcastify_calls"] as const;

interface MixerEditorProps {
  /** Remembers whether this section is open under this key; see Collapsible. */
  persistKey?: string;
  mixer: Mixer;
  mixerIndex: number;
  onChange: (key: string | number, next: Mixer) => void;
  onRemove: (key: string | number) => void;
  onDuplicate: (key: string | number) => void;
  pathPrefix: string;
  jumpTarget?: { path: string; nonce: number } | null;
  onRevealSecret?: (fieldPath: string) => Promise<string>;
  /** Every channel an output can be copied to, across the whole instance -- see OutputEditor. */
  channelTargets: ChannelTarget[];
  onCopyOutputToChannel: (output: Output, target: ChannelTarget) => void;
}

/** Editor for a top-level mixer definition, which channel outputs of type "mixer" route audio into by name. */
export const MixerEditor = memo(function MixerEditor({
  mixer,
  mixerIndex,
  onChange,
  onRemove,
  onDuplicate,
  pathPrefix,
  jumpTarget,
  onRevealSecret,
  channelTargets,
  onCopyOutputToChannel,
  persistKey,
}: MixerEditorProps) {
  const mixerKey = uiKeyOf(mixer, mixerIndex);
  const remoteInputsOk = useForkFeature("mixer_remote");
  const emitChange = useCallback((next: Mixer) => onChange(mixerKey, next), [onChange, mixerKey]);
  const openSignal = jumpTarget && pathStartsWith(jumpTarget.path, pathPrefix) ? jumpTarget.nonce : undefined;
  // Mirrors `mixer` so the output-level callbacks below can look up an output's
  // current index by its uiKeyOf key at call time -- same pattern as ChannelEditor's
  // channelRef.
  const mixerRef = useRef(mixer);
  mixerRef.current = mixer;
  const handleOutputChange = useCallback(
    (key: string | number, next: Output) => {
      const outputs = mixerRef.current.outputs;
      const idx = outputs.findIndex((o, i) => uiKeyOf(o, i) === key);
      if (idx === -1) return;
      emitChange({ ...mixerRef.current, outputs: updateAt(outputs, idx, next as Exclude<Output, { type: "mixer" }>) });
    },
    [emitChange]
  );
  const handleOutputRemove = useCallback(
    (key: string | number) => {
      const outputs = mixerRef.current.outputs;
      const idx = outputs.findIndex((o, i) => uiKeyOf(o, i) === key);
      if (idx === -1) return;
      emitChange({ ...mixerRef.current, outputs: removeAt(outputs, idx) });
    },
    [emitChange]
  );
  const handleOutputDuplicate = useCallback(
    (key: string | number) => {
      const outputs = mixerRef.current.outputs;
      const idx = outputs.findIndex((o, i) => uiKeyOf(o, i) === key);
      if (idx === -1) return;
      emitChange({ ...mixerRef.current, outputs: duplicateAt(outputs, idx, cloneWithNewUiKeys) });
    },
    [emitChange]
  );
  return (
    <Collapsible
      openSignal={openSignal}
      persistKey={persistKey}
      className={`${sectionCardClass} bg-slate-900`}
      titleClassName="text-lg font-semibold text-slate-100"
      title={
        <>
          Mixer: {mixer.name || "(no name)"}
          <OffBadge item={mixer} />
        </>
      }
      headerActions={
        <RowActions
          label={`mixer ${mixer.name || "(no name)"}`}
          inline={<StateSelect item={mixer} onChange={emitChange} label={`mixer ${mixer.name || "(no name)"}`} tooltip={MIXER_TOOLTIPS.state} standby />}
        >
          <button type="button" onClick={() => onDuplicate(mixerKey)} className={addButtonClass}>
            Duplicate mixer
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Remove the mixer '${mixer.name || "(no name)"}'? This also removes its outputs.`)) onRemove(mixerKey);
            }}
            className={removeButtonClass}
          >
            Remove mixer
          </button>
        </RowActions>
      }
    >
      <div className={responsiveGrid3}>
        <Field label="Name" tooltip={MIXER_TOOLTIPS.name}>
          <input className={inputClass} value={mixer.name} onChange={(e) => emitChange({ ...mixer, name: e.target.value })} />
        </Field>
        <Advanced of={mixer} keys={ADVANCED_MIXER} pathPrefix={pathPrefix} jumpTarget={jumpTarget}>
          <div className={responsiveGrid3}>
            <Field label="High-pass filter (Hz)" tooltip={MIXER_TOOLTIPS.highpass}>
              <input
                type="number"
                className={inputClass}
                placeholder="Default: 100"
                value={mixer.highpass ?? ""}
                onChange={(e) => emitChange({ ...mixer, highpass: numberOrUndefined(e.target.value) })}
              />
            </Field>
            <Field label="Low-pass filter (Hz)" tooltip={MIXER_TOOLTIPS.lowpass}>
              <input
                type="number"
                className={inputClass}
                placeholder="Default: 2500"
                value={mixer.lowpass ?? ""}
                onChange={(e) => emitChange({ ...mixer, lowpass: numberOrUndefined(e.target.value) })}
              />
            </Field>
            <Field
              label="Reserve inputs"
              tooltip={MIXER_TOOLTIPS.reserveInputs}
              requires="reserve"
              hasValue={mixer.reserve_inputs !== undefined}
            >
              <input
                type="number"
                min="0"
                step="1"
                className={inputClass}
                placeholder="Default: 0"
                value={mixer.reserve_inputs ?? ""}
                onChange={(e) => emitChange({ ...mixer, reserve_inputs: numberOrUndefined(e.target.value) })}
              />
            </Field>
          </div>
        </Advanced>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between">
          <h5 className="text-sm font-medium text-slate-400">Outputs</h5>
          <button
            type="button"
            className={addButtonClass}
            onClick={() => emitChange({ ...mixer, outputs: appendItem(mixer.outputs, defaultIcecastOutput()) })}
          >
            + Add output
          </button>
        </div>
        {mixer.outputs.map((output, i) => (
          <OutputEditor
            key={uiKeyOf(output, i)}
            output={output}
            outputIndex={i}
            excludeTypes={NOT_IN_MIXER}
            onChange={handleOutputChange}
            onRemove={handleOutputRemove}
            onDuplicate={handleOutputDuplicate}
            pathPrefix={`${pathPrefix}.outputs[${i}]`}
            jumpTarget={jumpTarget}
            onRevealSecret={onRevealSecret}
            channelTargets={channelTargets}
            onCopyOutputToChannel={onCopyOutputToChannel}
          />
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between">
          <h5 className="text-sm font-medium text-slate-400" title={MIXER_TOOLTIPS.remoteInputsSection}>
            Inputs from other instances
            {!remoteInputsOk && <NeedsFork />}
          </h5>
          <button
            type="button"
            disabled={!remoteInputsOk}
            className={`${addButtonClass} disabled:cursor-not-allowed disabled:opacity-50`}
            onClick={() => emitChange({ ...mixer, remote_inputs: appendItem(mixer.remote_inputs ?? [], defaultMixerRemoteInput()) })}
          >
            + Add input
          </button>
        </div>
        {(mixer.remote_inputs ?? []).map((input, i) => (
          <MixerRemoteInputFields
            key={uiKeyOf(input, i)}
            input={input}
            onChange={(next) => emitChange({ ...mixer, remote_inputs: updateAt(mixer.remote_inputs ?? [], i, next) })}
            onRemove={() => emitChange({ ...mixer, remote_inputs: removeAt(mixer.remote_inputs ?? [], i) })}
          />
        ))}
      </div>
    </Collapsible>
  );
});

function MixerRemoteInputFields({
  input,
  onChange,
  onRemove,
}: {
  input: MixerRemoteInput;
  onChange: (input: MixerRemoteInput) => void;
  onRemove: () => void;
}) {
  return (
    <div className={`${nestedCardClass} space-y-2 bg-slate-800`}>
      <div className={responsiveGrid2}>
        <Field label="Socket path" tooltip={MIXER_TOOLTIPS.remoteInputListenPath}>
          <input className={inputClass} value={input.listen_path} onChange={(e) => onChange({ ...input, listen_path: e.target.value })} />
        </Field>
        <Field label="Stream ID" tooltip={MIXER_TOOLTIPS.remoteInputStreamId}>
          <input
            type="number"
            min="0"
            step="1"
            className={inputClass}
            value={input.stream_id}
            onChange={(e) => onChange({ ...input, stream_id: e.target.value === "" ? 0 : Number(e.target.value) })}
          />
        </Field>
        <Field label="Ampfactor" tooltip={MIXER_TOOLTIPS.remoteInputAmpfactor}>
          <input
            type="number"
            step="0.1"
            className={inputClass}
            placeholder="Default: 1.0"
            value={input.ampfactor ?? ""}
            onChange={(e) => onChange({ ...input, ampfactor: numberOrUndefined(e.target.value) })}
          />
        </Field>
        <Field label="Balance" tooltip={MIXER_TOOLTIPS.remoteInputBalance}>
          <input
            type="number"
            step="0.1"
            min="-1"
            max="1"
            className={inputClass}
            placeholder="Default: 0.0"
            value={input.balance ?? ""}
            onChange={(e) => onChange({ ...input, balance: numberOrUndefined(e.target.value) })}
          />
        </Field>
        <Field label="Label" tooltip={MIXER_TOOLTIPS.remoteInputLabel}>
          <input className={inputClass} value={input.label ?? ""} onChange={(e) => onChange({ ...input, label: e.target.value || undefined })} />
        </Field>
      </div>
      <button type="button" onClick={onRemove} className={removeButtonClass}>
        Remove input
      </button>
    </div>
  );
}
