import { rowState, withRowState, type RowState, type Switches } from "../lib/row-state.js";
import { useForkFeature } from "../state/AirbandBuildContext.js";

const LABEL: Record<RowState, string> = { on: "On", standby: "Standby", off: "Off" };

/** On, Standby or Off for a device, channel, output or mixer. Only channels and mixers have a standby. */
export function StateSelect<T extends Switches>({
  item,
  onChange,
  label,
  tooltip,
  standby = false,
}: {
  item: T;
  onChange: (next: T) => void;
  /** What it switches, e.g. "Channel 151.1600 MHz". */
  label: string;
  tooltip: string;
  standby?: boolean;
}) {
  const live = useForkFeature("control_socket");
  const state = rowState(item);
  // A build without a control socket can't turn it on live; a value that's already there still shows.
  const showStandby = state === "standby" || (standby && live);
  return (
    <select
      aria-label={`State of ${label}`}
      title={tooltip}
      value={state}
      onChange={(e) => onChange(withRowState(item, e.target.value as RowState))}
      className={`h-10 rounded border border-slate-700 bg-slate-900 px-2 text-base focus:border-sky-500 focus:outline-none lg:h-7 lg:px-1.5 lg:text-xs ${
        state === "on" ? "text-slate-300" : "text-amber-300"
      }`}
    >
      <option value="on">{LABEL.on}</option>
      {showStandby && <option value="standby">{LABEL.standby}</option>}
      <option value="off">{LABEL.off}</option>
    </select>
  );
}
