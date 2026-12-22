import { memo, useMemo } from "react";
import type { HardwareSnapshot, InstanceSummary } from "../api/client.js";
import { GuardedLink } from "../components/GuardedLink.js";
import { HealthLight } from "../components/HealthLight.js";
import { instanceDescription } from "../components/layout/InstanceLabel.js";
import { bandPosition, bandRows, receivingChannels, type BandChannel, type BandRow, type ReceivingChannel } from "../lib/band-view.js";
import { instanceNotice, NOTICE_TEXT, type InstanceNotice } from "../lib/instance-status.js";
import { useHardwareFeed } from "../lib/use-hardware-feed.js";
import { useInstanceList } from "../state/InstanceListContext.js";

const mhz = (hz: number, digits = 3) => (hz / 1e6).toFixed(digits);
/** A channel's own frequency: four decimals only when it needs them. */
const channelMhz = (hz: number) => mhz(hz, 4).replace(/0$/, "");
const instanceHref = (name: string) => `/instances/${encodeURIComponent(name)}`;
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

function ReceivingCard({ channel }: { channel: ReceivingChannel }) {
  return (
    <li className="w-56 flex-shrink-0">
      <GuardedLink
        to={instanceHref(channel.instance)}
        className="block rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 hover:border-emerald-500/70"
      >
        <span className="block text-lg font-semibold leading-6 tabular-nums text-slate-50">{channelMhz(channel.freqHz)} MHz</span>
        <span className="block truncate text-[13px] text-emerald-300">
          {channel.label ? `${channel.label} · ${channel.instance}` : channel.instance}
        </span>
      </GuardedLink>
    </li>
  );
}

/** One line of fixed height that scrolls sideways, so the page doesn't jump each time a transmission starts or stops. */
function ReceivesNow({ channels, message }: { channels: ReceivingChannel[]; message: string }) {
  return (
    <section>
      <h2 className="mb-3 text-[15px] font-semibold text-slate-50">Receives now</h2>
      {channels.length === 0 ? (
        <p className="flex h-[4.5rem] items-center rounded-lg border border-dashed border-slate-800 px-3.5 text-sm text-slate-400">{message}</p>
      ) : (
        <ul className="flex h-[4.5rem] gap-2.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
          {channels.map((c) => (
            <ReceivingCard key={`${c.instance}/${c.freqHz}`} channel={c} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Tick({ channel, row, running }: { channel: BandChannel; row: BandRow; running: boolean }) {
  const mark = !running || !channel.enabled ? "inset-y-1.5 w-0.5 bg-slate-600" : channel.receiving ? "inset-y-0.5 w-1 bg-emerald-400" : "inset-y-1.5 w-0.5 bg-sky-400";
  return (
    // Wider than its mark, so the mouse can find it.
    <span
      className={`absolute inset-y-0 w-2 -translate-x-1/2 ${channel.receiving ? "z-10" : ""}`}
      style={{ left: `${bandPosition(channel.freqHz, row)}%` }}
      title={`${channelMhz(channel.freqHz)} MHz${channel.label ? `, ${channel.label}` : ""}${channel.enabled ? "" : " (off)"}`}
    >
      <span className={`absolute left-1/2 -translate-x-1/2 rounded-sm ${mark}`} />
    </span>
  );
}

function BandStrip({ row }: { row: BandRow }) {
  const { instance, channels } = row;
  const running = instance.status.activeState === "active" && !row.sdrFailed;
  const notice: InstanceNotice | null = row.sdrFailed && instance.status.activeState === "active" ? { word: "SDR failed", tone: "bad" } : instanceNotice(instance);
  const receiving = channels.filter((c) => c.receiving).length;
  return (
    <li className="border-t border-slate-800">
      <GuardedLink
        to={instanceHref(instance.name)}
        className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 py-2 hover:bg-slate-900/60 sm:grid-cols-[8.5rem_minmax(0,1fr)_9rem]"
      >
        <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-100" title={instanceDescription(instance)}>
          <HealthLight state={instance.status.activeState} attention={instance.pendingRestart} />
          <span className="truncate">{instance.name}</span>
          {row.serial && <span className="flex-shrink-0 text-xs font-normal text-slate-400">{row.serial}</span>}
        </span>
        <span className="relative order-last col-span-2 block h-7 overflow-hidden rounded bg-slate-900 sm:order-none sm:col-span-1">
          <span className="sr-only">
            {channels.length} {plural(channels.length, "channel", "channels")}
            {receiving > 0 && `, ${receiving} ${plural(receiving, "receives", "receive")} now`}
          </span>
          {channels.map((c, i) => (
            <Tick key={i} channel={c} row={row} running={running} />
          ))}
        </span>
        {notice ? (
          <span className={`text-right text-[13px] sm:text-left ${NOTICE_TEXT[notice.tone]}`}>{notice.word === "Restart" ? "Restart necessary" : notice.word}</span>
        ) : (
          <span className="text-right text-[13px] tabular-nums text-slate-400 sm:text-left">
            {channels.length === 0 && row.highHz === 0 ? "No channels" : row.scan ? "Scan" : `${mhz(row.lowHz)}–${mhz(row.highHz)}`}
          </span>
        )}
      </GuardedLink>
    </li>
  );
}

const BandView = memo(function BandView({ instances, snapshot, feedError }: { instances: InstanceSummary[]; snapshot: HardwareSnapshot | null; feedError: boolean }) {
  const rows = useMemo(() => bandRows(instances, snapshot), [instances, snapshot]);
  const receiving = useMemo(() => receivingChannels(rows), [rows]);
  const running = instances.filter((i) => i.status.activeState === "active").length;
  const anyLive = snapshot?.instances.some((i) => i.live) ?? false;
  const message = snapshot === null ? (feedError ? "Live data is not available." : "Loading…") : anyLive ? "No channels receive now." : "Live data is not available.";
  return (
    <div className="space-y-7">
      <div>
        <h1 className="text-xl font-semibold text-slate-50">Overview</h1>
        <p className="mt-1 text-sm text-slate-400">
          {running} of {instances.length} {plural(instances.length, "instance runs", "instances run")}.
          {anyLive && receiving.length > 0 && ` ${receiving.length} ${plural(receiving.length, "channel receives", "channels receive")} now.`}
        </p>
      </div>
      <ReceivesNow channels={receiving} message={message} />
      <section>
        <h2 className="mb-3 text-[15px] font-semibold text-slate-50">Channels in each SDR window (MHz)</h2>
        <ul>
          {rows.map((row) => (
            <BandStrip key={row.key} row={row} />
          ))}
        </ul>
      </section>
    </div>
  );
});

/** Landing page: what receives now, then every SDR's window with its channels in place. */
export function OverviewPage() {
  const { instances } = useInstanceList();
  const { snapshot, error } = useHardwareFeed();

  if (instances === null) return <p className="text-slate-400">Loading…</p>;

  if (instances.length === 0) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-lg font-medium text-slate-200">There are no instances.</p>
        <p className="max-w-sm text-sm text-slate-400">Each instance is one rtl_airband process with its own configuration file.</p>
        <GuardedLink to="/instances/new" className="rounded bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500">
          Add an instance
        </GuardedLink>
      </div>
    );
  }

  return <BandView instances={instances} snapshot={snapshot} feedError={error !== null} />;
}
