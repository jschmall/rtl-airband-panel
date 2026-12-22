import { memo, useEffect, useId, useState, type ReactNode } from "react";
import type { SdrHealth } from "../../api/client.js";
import {
  autoPpmSummary,
  correctionAdvice,
  formatCount,
  formatDb,
  formatMHz,
  formatRate,
  formatSigned,
  formatSpan,
  gainAdvice,
  gainText,
  instanceEditorHref,
  needsAttention,
  problemsOf,
  saveCorrectionHref,
  sdrEditorHref,
  sdrTitle,
  unsavedAutoCorrection,
  type Advice,
  type HistoryPoint,
  type IssueLevel,
  type SdrIssue,
} from "../../lib/hardware-format.js";
import { HARDWARE_TOOLTIPS } from "../../lib/stats-descriptions.js";
import { GuardedLink } from "../GuardedLink.js";
import { Tooltip } from "../Tooltip.js";
import { ChannelTable } from "./ChannelTable.js";
import { HeadroomMeter } from "./HeadroomMeter.js";
import { Sparkline } from "./Sparkline.js";

const ADVICE_STYLE: Record<Advice["tone"], { color: string; icon: ReactNode }> = {
  ok: { color: "text-emerald-300", icon: <polyline points="2.5,6.5 5,9 9.5,3.5" /> },
  // Something to change: lower the gain, fix the correction.
  warn: { color: "text-amber-300", icon: <path d="M2 6h7M6.5 3l3 3-3 3" /> },
  // Optional: room to raise the gain.
  info: { color: "text-sky-300", icon: <path d="M6 10V2.5M3 5.5l3-3 3 3" /> },
  pending: {
    color: "text-slate-400",
    icon: (
      <>
        <circle cx="6" cy="6" r="4.5" />
        <path d="M6 3.5V6l1.5 1.5" />
      </>
    ),
  },
};

function AdviceLine({ advice }: { advice: Advice }) {
  const { color, icon } = ADVICE_STYLE[advice.tone];
  return (
    <p className={`mt-1 flex items-start gap-1 text-xs font-medium ${color}`}>
      <svg aria-hidden="true" viewBox="0 0 12 12" className="mt-0.5 h-3 w-3 shrink-0 fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {icon}
      </svg>
      <span>{advice.text}</span>
    </p>
  );
}

function Tile({
  label,
  tooltip,
  value,
  sub,
  advice,
  children,
}: {
  label: string;
  tooltip: string;
  value: string;
  sub?: ReactNode;
  advice?: Advice | null;
  children?: ReactNode;
}) {
  return (
    <div className="min-w-0 rounded-md border border-slate-800 bg-slate-950/40 p-3">
      <p className="text-xs text-slate-400">
        <Tooltip content={tooltip} className="cursor-help underline decoration-dotted decoration-slate-600 underline-offset-2">
          {label}
        </Tooltip>
      </p>
      <p className="mt-0.5 break-words text-lg font-semibold tabular-nums text-slate-100">{value}</p>
      {sub && <div className="break-words text-xs text-slate-400">{sub}</div>}
      {advice && <AdviceLine advice={advice} />}
      {children && <div className="mt-2">{children}</div>}
    </div>
  );
}

function Setting({ label, tooltip, value }: { label: string; tooltip: string; value: string }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-slate-400">
        <Tooltip content={tooltip} className="cursor-help underline decoration-dotted decoration-slate-600 underline-offset-2">
          {label}
        </Tooltip>
      </dt>
      <dd className="tabular-nums text-slate-200">{value}</dd>
    </div>
  );
}

interface SdrCardProps {
  instance: string;
  sdr: SdrHealth;
  live: boolean;
  history: HistoryPoint[];
  /** What's wrong with it (sdrIssues), for the header badge. */
  issues?: readonly SdrIssue[];
  /** Why readings aren't live, shown on the card when there's no instance header above it. */
  notLive?: string;
}

const ISSUE_BADGE: Record<IssueLevel | "ok", string> = {
  critical: "border-red-500/40 bg-red-500/10 text-red-300",
  warn: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  info: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  ok: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
};

/** "OK", or how many problems with the worst one's colour; the tooltip lists everything. */
function IssueBadge({ issues }: { issues: readonly SdrIssue[] }) {
  const worst = issues[0]?.level ?? "ok";
  const problems = problemsOf(issues).length;
  const text = problems > 0 ? `${problems} problem${problems === 1 ? "" : "s"}` : issues.length > 0 ? "Information" : "OK";
  const content = issues.length === 0 ? "This SDR has no problems." : issues.map((i) => `• ${i.text}`).join("\n");
  return (
    <Tooltip content={content} className={`cursor-help rounded border px-1.5 text-[11px] font-medium ${ISSUE_BADGE[worst]}`}>
      {text}
    </Tooltip>
  );
}

/** auto_ppm's state and the learned correction, with a link to keep it. */
function AutoPpmRow({ instance, sdr }: { instance: string; sdr: SdrHealth }) {
  const a = sdr.autoPpm;
  const summary = autoPpmSummary(sdr);
  if (!a || !summary) return null;
  const unsaved = unsavedAutoCorrection(sdr);
  const age = a.lastAdjustAgeS === null ? null : a.lastAdjustAgeS < 120 ? `${a.lastAdjustAgeS} s ago` : `${Math.round(a.lastAdjustAgeS / 60)} min ago`;
  const limits = [
    `Channels in use: ${a.contributing} of ${a.eligible}.`,
    `Interval: ${a.intervalS} s.`,
    `Maximum correction: ${a.maxPpm} ppm.`,
    a.deadbandPpm !== null && `Error to ignore: ${a.deadbandPpm.toFixed(2)} ppm.`,
    a.minVoters !== null && a.minVoters > 1 && `Minimum channels in agreement: ${a.minVoters}.`,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <div className="mb-3 rounded-md border border-slate-800 bg-slate-950/40 px-3 py-2 text-xs">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="text-slate-400">
          <Tooltip content={`${HARDWARE_TOOLTIPS.autoPpm}\n${limits}`} className="cursor-help underline decoration-dotted decoration-slate-600 underline-offset-2">
            Automatic correction
          </Tooltip>
        </span>
        <span className="tabular-nums text-slate-200">
          {sdr.correction ?? "?"} ppm now, {sdr.configCorrection ?? 0} ppm in the config
        </span>
        {a.enabled && (
          <span className="tabular-nums text-slate-400">
            {a.adjustments} adjustment{a.adjustments === 1 ? "" : "s"}
            {age ? `, the last ${age}` : ""}
          </span>
        )}
        {unsaved !== null && (
          <GuardedLink
            to={saveCorrectionHref(instance, sdr, unsaved)}
            className="rounded border border-sky-500/50 lg:ml-auto px-2 py-0.5 font-medium text-sky-300 hover:bg-sky-500/10"
            title="This opens the editor with the new correction. Examine it, then save it. Each restart uses the correction in the config."
          >
            Save {unsaved} ppm to the config…
          </GuardedLink>
        )}
      </div>
      <AdviceLine advice={summary} />
    </div>
  );
}

/**
 * One SDR: a line while it's healthy, its full card on a press. An SDR that
 * needs attention opens by itself, and then stays open until someone closes
 * it, so the page doesn't move as a finding comes and goes.
 */
function SdrCardImpl({ instance, sdr, live, history, issues, notLive }: SdrCardProps) {
  const attention = needsAttention(issues);
  const [open, setOpen] = useState(attention);
  useEffect(() => {
    if (attention) setOpen(true);
  }, [attention]);
  const detailsId = useId();
  const title = sdrTitle(sdr);
  const problems = problemsOf(issues);

  return (
    <section className="rounded-lg border border-slate-700 bg-slate-900/60 p-3 lg:px-4" aria-label={`${instance} ${title}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="min-w-0 font-medium text-slate-100">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls={detailsId}
            className="flex min-w-0 items-baseline gap-2 text-left hover:text-sky-300"
          >
            <span aria-hidden="true" className={`text-[10px] text-slate-500 transition-transform ${open ? "rotate-90" : ""}`}>
              ▶
            </span>
            <span className="min-w-0 break-words">{title}</span>
          </button>
        </h3>
        <span className="text-xs text-slate-400">
          <GuardedLink to={instanceEditorHref(instance)} className="hover:text-sky-300 hover:underline decoration-slate-500 underline-offset-2" title="Open this instance">
            {instance}
          </GuardedLink>
          {sdr.mode === "scan" ? " · scan" : ""}
        </span>
        {issues && <IssueBadge issues={issues} />}
        {open ? (
          <GuardedLink to={sdrEditorHref(instance, sdr)} className="ml-auto text-xs text-sky-400 hover:text-sky-300">
            Edit device
          </GuardedLink>
        ) : (
          <span className="ml-auto flex flex-wrap gap-x-4 text-xs tabular-nums text-slate-400">
            <span>{formatMHz(sdr.centerFreqHz, 3)}</span>
            {sdr.headroomDb !== null && <span>Headroom {formatDb(sdr.headroomDb)}</span>}
          </span>
        )}
      </header>
      {problems.length > 0 && (
        <ul className="mt-1.5 space-y-0.5 pl-4 text-xs">
          {problems.map((p) => (
            <li key={p.text} className={p.level === "critical" ? "text-red-300" : "text-amber-300"}>
              {p.text}
              {p.fromLog && (
                <>
                  {" "}
                  <GuardedLink to="/errors" className="text-sky-400 hover:text-sky-300">
                    Show errors
                  </GuardedLink>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <div id={detailsId}>{open && <SdrDetails instance={instance} sdr={sdr} live={live} history={history} notLive={notLive} />}</div>
    </section>
  );
}

/** Everything about one SDR: its settings, readings with their trends and advice, and its channels. */
function SdrDetails({ instance, sdr, live, history, notLive }: Omit<SdrCardProps, "issues">) {
  const [showChannels, setShowChannels] = useState(false);
  const series = (pick: (p: HistoryPoint) => number | null) => history.map((p) => ({ ts: p.ts, value: pick(p) }));

  return (
    <div className="mt-3">
      {notLive && <p className="mb-3 text-xs text-amber-300">No live data. {notLive} The values are from the config.</p>}

      <dl className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs">
        <Setting label="Center frequency" tooltip={HARDWARE_TOOLTIPS.centerSpan} value={formatMHz(sdr.centerFreqHz)} />
        <Setting label="Window" tooltip={HARDWARE_TOOLTIPS.centerSpan} value={formatSpan(sdr.sampleRateHz)} />
        {sdr.tunerBandwidthHz !== null && <Setting label="Tuner bandwidth" tooltip={HARDWARE_TOOLTIPS.centerSpan} value={formatSpan(sdr.tunerBandwidthHz)} />}
        <Setting label="Gain" tooltip={HARDWARE_TOOLTIPS.gain} value={gainText(sdr)} />
        {sdr.correction !== null && (
          <Setting label="Correction" tooltip={HARDWARE_TOOLTIPS.freqError} value={`${sdr.correction} ${sdr.correctionUnit}`} />
        )}
      </dl>

      {live && <AutoPpmRow instance={instance} sdr={sdr} />}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
        <Tile
          label="Headroom"
          tooltip={HARDWARE_TOOLTIPS.headroom}
          value={formatDb(sdr.headroomDb)}
          sub={sdr.peakDbfs !== null ? `Peak ${formatDb(sdr.peakDbfs, "dBFS")}` : undefined}
          advice={live ? gainAdvice(sdr, history) : null}
        >
          <HeadroomMeter peakDbfs={sdr.peakDbfs} headroomDb={sdr.headroomDb} />
          <Sparkline points={series((p) => p.headroomDb)} label="Headroom trend" format={(v) => `${v.toFixed(1)} dB`} />
        </Tile>
        <Tile label="Noise floor" tooltip={HARDWARE_TOOLTIPS.noiseFloor} value={formatDb(sdr.noiseFloorDbfs, "dBFS")}>
          <Sparkline points={series((p) => p.noiseFloorDbfs)} label="Noise floor trend" format={(v) => `${v.toFixed(1)} dBFS`} />
        </Tile>
        <Tile
          label="Frequency error"
          tooltip={HARDWARE_TOOLTIPS.freqError}
          value={formatSigned(sdr.freqErrorPpm, "ppm", 2)}
          sub={
            sdr.freqErrorSamples > 0
              ? `${sdr.freqErrorSamples} channel${sdr.freqErrorSamples === 1 ? "" : "s"}`
              : live
                ? "No transmission yet"
                : undefined
          }
          advice={correctionAdvice(sdr)}
        >
          <Sparkline points={series((p) => p.freqErrorPpm)} label="Frequency error trend" format={(v) => `${v.toFixed(2)} ppm`} />
        </Tile>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
          <Tile
            label="Buffer overflows"
            tooltip={HARDWARE_TOOLTIPS.dropped}
            value={formatCount(sdr.bufferOverflows)}
            sub={formatRate(sdr.overflowsPerSec) || undefined}
          />
          <Tile
            label="Clipped samples"
            tooltip={HARDWARE_TOOLTIPS.clipped}
            value={formatCount(sdr.clippedSamples)}
            sub={formatRate(sdr.clippedPerSec) || undefined}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowChannels((v) => !v)}
        aria-expanded={showChannels}
        className="mt-1 py-2 text-xs text-sky-400 hover:text-sky-300 lg:mt-3 lg:py-0"
      >
        {showChannels ? "Hide channels" : `Show channels (${sdr.channels.length})`}
      </button>
      {showChannels && (
        <div className="mt-2">
          <ChannelTable channels={sdr.channels} scan={sdr.mode === "scan"} />
        </div>
      )}
    </div>
  );
}

export const SdrCard = memo(SdrCardImpl);
