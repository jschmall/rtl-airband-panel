import type { InstanceSummary } from "../../api/client.js";
import { instanceNotice, NOTICE_TEXT } from "../../lib/instance-status.js";
import { healthLabel } from "../HealthLight.js";

/** MHz with three decimals, or the fourth when it isn't zero (e.g. 12.5 kHz steps). */
export function formatCenterMHz(hz: number): string {
  return (hz / 1e6).toFixed(4).replace(/0$/, "");
}

/** The row's hover text: the name, every SDR with its serial number, and the status. */
export function instanceDescription(instance: InstanceSummary): string {
  const sdrs = (instance.devices ?? []).map((d) =>
    [
      d.serial !== undefined ? `Serial number ${d.serial}` : "",
      d.centerFreqHz !== undefined ? `${d.serial !== undefined ? "center" : "Center"} ${formatCenterMHz(d.centerFreqHz)} MHz` : "",
    ]
      .filter(Boolean)
      .join(", ")
  );
  return [
    instance.name,
    ...sdrs.filter(Boolean),
    `Status: ${healthLabel(instance.status.activeState)}`,
    instance.pendingRestart ? "Restart the instance to use the saved changes." : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** The right side of a row: the problem in one word, else the first SDR's center frequency. */
function detail(instance: InstanceSummary): { text: string; className: string } {
  const notice = instanceNotice(instance);
  if (notice) return { text: notice.word, className: NOTICE_TEXT[notice.tone] };
  const devices = instance.devices ?? [];
  const center = devices[0]?.centerFreqHz;
  const more = devices.length > 1 ? `+${devices.length - 1}` : "";
  return { text: [center !== undefined ? formatCenterMHz(center) : "", more].filter(Boolean).join(" "), className: "tabular-nums text-slate-400" };
}

/** An instance's name, with its problem or center frequency on the right. A long name is cut short first. */
export function InstanceLabel({ instance }: { instance: InstanceSummary }) {
  const { text, className } = detail(instance);
  return (
    <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3">
      <span className="truncate">{instance.name}</span>
      {text && <span className={`flex-shrink-0 text-xs ${className}`}>{text}</span>}
    </span>
  );
}
