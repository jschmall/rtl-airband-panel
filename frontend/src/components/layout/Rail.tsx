import { useMemo, useState } from "react";
import { sortByProblem } from "../../lib/instance-status.js";
import { useInstanceList, type Connection } from "../../state/InstanceListContext.js";
import { applyThemePreference, loadThemePreference, type ThemePreference } from "../../lib/theme.js";
import { GuardedLink, GuardedNavLink } from "../GuardedLink.js";
import { HealthLight } from "../HealthLight.js";
import { InstanceLabel, instanceDescription } from "./InstanceLabel.js";
import { ErrorsBadge, NAV_ITEMS } from "./nav.js";

const navItemClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm ${
    isActive ? "bg-slate-800 text-slate-50" : "text-slate-300 hover:bg-slate-800/60 hover:text-slate-50"
  }`;

/** Shown only when there's a problem: no news is good news. */
const CONNECTION: Record<Exclude<Connection, "live">, { label: string; light: string; title: string }> = {
  polling: { label: "No live updates", light: "bg-amber-500", title: "The panel gets new data every 20 seconds." },
  offline: { label: "No connection", light: "bg-red-500", title: "The panel cannot connect to the server." },
};

const THEME_NEXT: Record<ThemePreference, ThemePreference> = { system: "dark", dark: "light", light: "system" };
const THEME_LABEL: Record<ThemePreference, string> = { system: "automatic", dark: "dark", light: "light" };

function RailFooter() {
  const { connection } = useInstanceList();
  const [theme, setTheme] = useState<ThemePreference>(loadThemePreference);
  const problem = connection === "live" ? null : CONNECTION[connection];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 px-3 py-2 text-xs text-slate-400">
      <button
        type="button"
        onClick={() => {
          const next = THEME_NEXT[theme];
          applyThemePreference(next);
          setTheme(next);
        }}
        title="Change the theme. Automatic uses the theme of your system."
        className="rounded px-1.5 py-1 hover:bg-slate-800 hover:text-slate-200"
      >
        Theme: {THEME_LABEL[theme]}
      </button>
      {problem && (
        <span role="status" className="flex items-center gap-1.5 px-1.5" title={problem.title}>
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${problem.light}`} />
          {problem.label}
        </span>
      )}
    </div>
  );
}

/**
 * Left navigation: app sections, then every instance, those with a problem first.
 * `instancesOnly` leaves the sections out, for the compact layout's drawer,
 * where TabNav has them.
 */
export function Rail({ instancesOnly = false }: { instancesOnly?: boolean }) {
  const { instances, filteredInstances, searchQuery, setSearchQuery, error } = useInstanceList();
  const listed = filteredInstances ?? instances;
  const shown = useMemo(() => listed && sortByProblem(listed), [listed]);
  const query = searchQuery.trim().toLowerCase();

  return (
    <nav aria-label={instancesOnly ? "Instances" : "Main"} className="flex h-full flex-col bg-slate-900/40">
      <GuardedLink to="/" className="flex items-center gap-2 px-4 pb-3 pt-4">
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 flex-shrink-0 fill-none stroke-sky-400" strokeWidth="1.8" strokeLinecap="round">
          <path d="M3 13a7 7 0 0 1 14 0" />
          <path d="M6 13a4 4 0 0 1 8 0" />
          <circle cx="10" cy="13" r="1.2" className="fill-sky-400" />
        </svg>
        <span className="truncate text-sm font-semibold tracking-tight text-slate-50">RTLSDR-Airband Panel</span>
      </GuardedLink>

      {!instancesOnly && (
        <div className="mb-4 space-y-0.5 px-2">
          {NAV_ITEMS.map(({ to, end, label, Icon, badge }) => (
            <GuardedNavLink key={to} to={to} end={end} className={navItemClass}>
              <Icon />
              {label}
              {badge && <ErrorsBadge className="ml-auto" />}
            </GuardedNavLink>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between px-4">
        <span className="text-[13px] text-slate-400">Instances</span>
        <GuardedNavLink to="/instances/new" title="Add an instance" aria-label="Add an instance" className="rounded px-2 text-lg leading-6 text-sky-400 hover:bg-slate-800">
          +
        </GuardedNavLink>
      </div>
      <div className="px-3 pb-2 pt-1">
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Find an instance"
          aria-label="Find an instance"
          title="Enter a name, a channel label or a frequency."
          className="h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-2 text-base lg:h-7 lg:text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
        />
      </div>

      {error && <p className="mx-3 mb-2 rounded bg-red-500/10 px-2 py-1 text-xs text-red-300">{error}</p>}

      <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
        {shown === null ? (
          <p className="px-2 text-xs text-slate-500">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="px-2 text-xs text-slate-500">{instances?.length ? `No results for "${searchQuery}".` : "There are no instances."}</p>
        ) : (
          shown.map((instance) => {
            const matched =
              query && !instance.name.toLowerCase().includes(query)
                ? [...new Set(instance.searchFields.filter((f) => f.toLowerCase().includes(query)))]
                : [];
            return (
              <GuardedNavLink
                key={instance.name}
                to={`/instances/${encodeURIComponent(instance.name)}`}
                title={instanceDescription(instance)}
                className={({ isActive }) =>
                  `block rounded-md px-2.5 py-2.5 text-sm lg:py-1.5 ${isActive ? "bg-slate-800 text-slate-50" : "text-slate-300 hover:bg-slate-800/60 hover:text-slate-50"}`
                }
              >
                <span className="flex items-center gap-2">
                  <HealthLight state={instance.status.activeState} attention={instance.pendingRestart} />
                  <InstanceLabel instance={instance} />
                </span>
                {matched.length > 0 && <span className="ml-4 block break-words text-xs text-slate-500 lg:truncate">{matched.join(", ")}</span>}
              </GuardedNavLink>
            );
          })
        )}
      </div>

      <RailFooter />
    </nav>
  );
}

/**
 * Takes no height and shows nothing, but is as wide as the Rail's instance
 * list would like to be: a row for every instance, filtered out or not (so the
 * panel doesn't jump while typing in the filter), with the list's paddings and
 * room for its scrollbar. Keep the rows in step with the Rail's.
 */
export function RailSizer() {
  const { instances } = useInstanceList();
  return (
    <div aria-hidden="true" className="invisible h-0 overflow-x-hidden overflow-y-scroll px-2">
      {instances?.map((instance) => (
        <div key={instance.name} className="flex w-max items-center gap-2 px-2.5 text-sm">
          <HealthLight state={instance.status.activeState} />
          <InstanceLabel instance={instance} />
        </div>
      ))}
    </div>
  );
}
