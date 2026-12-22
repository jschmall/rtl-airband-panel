import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import type { RtlAirbandConfig } from "../types/config.js";
import type { ValidationIssue } from "../types/config.js";
import { api, ApiError, type AirbandBuild, type LiveApplyOutcome } from "../api/client.js";
import { AirbandBanner } from "../components/AirbandBanner.js";
import { AirbandBuildProvider } from "../state/AirbandBuildContext.js";
import { buildLabel, hasFeature } from "../lib/airband-build.js";
import { ConfigEditor } from "../components/ConfigEditor.js";
import { ValidationBanner } from "../components/ValidationBanner.js";
import { GuardedLink } from "../components/GuardedLink.js";
import { InstanceLogs } from "../components/InstanceLogs.js";
import { InstanceServiceAccount } from "../components/InstanceServiceAccount.js";
import { useInstanceList } from "../state/InstanceListContext.js";
import { useUnsavedChanges } from "../state/UnsavedChangesContext.js";
import { assignUiKeysDeep, stampOutputMatchIndices } from "../lib/keys.js";
import { getValueAtPath } from "../lib/validation-path.js";
import { classifySkippedRequiresRestart } from "../lib/live-apply.js";
import { formatUptime } from "../lib/time-format.js";
import { ChangePreview, usePlanPreview } from "../components/ChangePreview.js";
import { useCompact } from "../lib/use-media.js";
import { useLiveValidation } from "../lib/live-validation.js";
import { HealthStatus } from "../components/HealthLight.js";
import { InstanceActions } from "../components/InstanceActions.js";

interface LoadError {
  /** "not-found" gets its own messaging (nothing to retry -- the instance is gone);
   *  everything else (network failure, 500, ...) gets a Retry button, since those
   *  are plausibly transient. */
  kind: "not-found" | "other";
  message: string;
}

export function InstanceEditPage() {
  const { name } = useParams<{ name: string }>();
  const compact = useCompact();
  const { instances, refresh: refreshInstanceList, pollBriefly } = useInstanceList();
  const { setDirty } = useUnsavedChanges();
  const [config, setConfig] = useState<RtlAirbandConfig | null>(null);
  // The last-loaded-or-saved config, compared against the live-edited `config`
  // to decide whether there's anything unsaved -- see the `isDirty` effect below.
  const [savedConfig, setSavedConfig] = useState<RtlAirbandConfig | null>(null);
  const [version, setVersion] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<LoadError | null>(null);
  const [errors, setErrors] = useState<ValidationIssue[]>([]);
  const [warnings, setWarnings] = useState<ValidationIssue[]>([]);
  const [warningsDismissed, setWarningsDismissed] = useState(false);
  const [pendingAction, setPendingAction] = useState<"save" | "restart" | "apply-live" | "check" | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  // Result of the most recent "Apply live" click -- kept separate from the plain-string
  // savedMessage above since it needs to render two lists (applied/skipped), not one line.
  const [liveApplyResult, setLiveApplyResult] = useState<LiveApplyOutcome | null>(null);
  // Set when the user clicks a validation issue in the banner -- nonce is bumped
  // (not just the path) so clicking the same issue twice still re-triggers the
  // scroll/expand even though the path string didn't change. See Collapsible's
  // openSignal prop.
  const [jumpTarget, setJumpTarget] = useState<{ path: string; nonce: number } | null>(null);
  // `?device=n` (the Hardware page's SDR links) opens and scrolls to that
  // device once its config is loaded, through the same jump as a validation
  // issue. Once per instance and device, so later edits don't re-jump.
  // `&correction=N` (the Hardware page's "Save to config", for a correction
  // auto_ppm learned) also puts N into that device's draft, unsaved, so it
  // goes through the usual change preview and Save / Apply live.
  const [searchParams] = useSearchParams();
  const deviceParam = searchParams.get("device");
  const correctionParam = searchParams.get("correction");
  const jumpedTo = useRef<string | null>(null);
  const [prefillMessage, setPrefillMessage] = useState<string | null>(null);
  const [jsonLoggingPending, setJsonLoggingPending] = useState(false);
  const [serviceAccountPending, setServiceAccountPending] = useState(false);
  const [airband, setAirband] = useState<AirbandBuild | null>(null);

  // Tracks the instance this page is currently showing, so an in-flight
  // save/check for the *previous* instance can tell it's stale once the user
  // has navigated away, and skip applying its result to this instance's state.
  const nameRef = useRef(name);
  useEffect(() => {
    nameRef.current = name;
  }, [name]);

  useEffect(() => {
    if (!config || deviceParam === null) return;
    const index = Number(deviceParam);
    const key = `${name}?${index}`;
    if (jumpedTo.current === key || !Number.isInteger(index) || !config.devices[index]) return;
    jumpedTo.current = key;
    setJumpTarget({ path: `$.devices[${index}]`, nonce: Date.now() });
    const correction = correctionParam === null ? NaN : Number(correctionParam);
    const device = config.devices[index]!;
    if (Number.isInteger(correction) && device.correction !== correction) {
      setConfig({ ...config, devices: config.devices.map((d, i) => (i === index ? { ...d, correction } : d)) });
      setPrefillMessage(
        `The correction of device ${index} is now ${correction} ppm. The value before was ${device.correction ?? 0} ppm. This change is not saved. Examine it, then save or apply it.`
      );
    }
  }, [config, name, deviceParam, correctionParam]);

  // Validation state (errors/warnings/etc.) is a result of an action taken
  // against one specific instance -- it must not carry over when the user
  // switches to editing a different instance's config.
  useEffect(() => {
    setErrors([]);
    setWarnings([]);
    setWarningsDismissed(false);
    setSavedMessage(null);
    setLiveApplyResult(null);
    setPendingAction(null);
    setPrefillMessage(null);
  }, [name]);

  const loadConfig = useCallback(() => {
    if (!name) return;
    setLoadError(null);
    api
      .getConfig(name)
      .then(({ config, version }) => {
        // Nothing server-side knows about these keys -- assign them once, here,
        // so every device/channel/output/mixer keeps its own UI state (open/
        // closed, remembered type-cache) even as items before it in a list are
        // added or removed. See lib/keys.ts. stampOutputMatchIndices also
        // records each output's load-time position, so a later save can
        // restore a still-redacted secret onto the right on-disk output even
        // if an earlier output in the same list was duplicated or removed.
        const keyed = stampOutputMatchIndices(assignUiKeysDeep(config));
        setConfig(keyed);
        setSavedConfig(keyed);
        setVersion(version);
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 404) {
          setLoadError({ kind: "not-found", message: `There is no instance with the name '${name}'.` });
        } else if (err instanceof ApiError) {
          setLoadError({ kind: "other", message: err.message });
        } else {
          setLoadError({ kind: "other", message: "The panel server does not respond. Make sure that you have a connection, then try again." });
        }
      });
  }, [name]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  // Which rtl_airband this instance runs, for soft-locking fork-only
  // features. Failing to find out locks nothing.
  const loadAirband = useCallback(() => {
    if (!name) return;
    api
      .getAirband(name)
      .then((build) => {
        if (nameRef.current === name) setAirband(build);
      })
      .catch(() => {
        if (nameRef.current === name) setAirband(null);
      });
  }, [name]);

  useEffect(() => {
    setAirband(null);
    loadAirband();
  }, [loadAirband]);

  // Two full-tree JSON.stringify passes over the whole config -- memoized so
  // it only re-runs when config/savedConfig actually change identity, not on
  // every render (e.g. the background instance-list poll re-rendering this
  // page while the user is mid-edit and neither config nor savedConfig moved).
  const isDirty = useMemo(
    () => config !== null && savedConfig !== null && JSON.stringify(config) !== JSON.stringify(savedConfig),
    [config, savedConfig]
  );

  // Covers an actual tab close/refresh/navigating to a URL outside the SPA.
  // In-app navigation (sidebar, header logo, "View stats") goes through
  // GuardedLink/GuardedNavLink instead, which reads the same shared flag.
  useEffect(() => {
    function handleBeforeUnload(e: BeforeUnloadEvent) {
      if (!isDirty) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  useEffect(() => {
    setDirty(isDirty);
  }, [isDirty, setDirty]);

  const summary = instances?.find((i) => i.name === name);
  // Preview whatever isn't running yet: unsaved edits, or a saved-but-unapplied config.
  const predicted = usePlanPreview(name, config, isDirty || summary?.pendingRestart === true);
  // A build without the fork's control socket can't apply anything live.
  const liveCapable = hasFeature(airband, "control_socket");
  const plan =
    predicted && !liveCapable && predicted.method === "live"
      ? { ...predicted, method: "restart" as const, restart: [...predicted.restart, ...predicted.live], live: [], interrupts: [] }
      : predicted;
  // The server's validator running in the browser: errors show up while
  // editing. Results from an actual save/check (incl. conflicts) take priority.
  const buildFeatures = airband && airband.kind !== "unknown" ? airband.features : null;
  const live = useLiveValidation(config, isDirty, buildFeatures);
  const liveErrors = errors.length === 0 ? (live?.errors ?? []) : [];

  // Don't leave the flag set for the next page this component happens to render for.
  useEffect(() => () => setDirty(false), [setDirty]);

  // Ctrl/Cmd+S saves without restarting -- the less disruptive of the two
  // actions, matching the "just save my work" intent of the shortcut.
  // Save-and-restart stays a deliberate button click, since it interrupts
  // live audio and already has its own confirm dialog.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        void handleSave(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  // Only ever called from a PasswordInput's "Show" click on a field still holding
  // the server's redaction placeholder -- fetches the unredacted config fresh
  // each time rather than caching it, since revealing a secret should stay a
  // deliberate, infrequent action (see backend `getSecrets`/`/secrets` route).
  // useCallback (not a plain function) so this stays a stable prop identity down
  // through ConfigEditor -- otherwise it alone would defeat React.memo on every
  // device/channel/output editor on every keystroke, regardless of the other
  // memoization work in that tree.
  const revealSecret = useCallback(
    async (fieldPath: string): Promise<string> => {
      if (!name) return "";
      const raw = await api.getSecrets(name);
      const value = getValueAtPath(raw, fieldPath);
      return typeof value === "string" ? value : "";
    },
    [name]
  );

  async function handleSave(restart: boolean) {
    if (!name || !config || pendingAction) return;
    if (restart && !window.confirm(`Save the config and restart '${name}'? The audio stops for a few seconds.`)) {
      return;
    }
    setPendingAction(restart ? "restart" : "save");
    setErrors([]);
    setSavedMessage(null);
    setLiveApplyResult(null);
    try {
      const result = await api.updateConfig(name, config, { restart, ifMatch: version ?? undefined });
      // The user may have navigated to a different instance while this request
      // was in flight -- its result belongs to `name`, not whatever instance
      // this page happens to be showing now, so drop it rather than let it
      // clobber that instance's state.
      if (nameRef.current !== name) return;
      setWarnings(result.warnings);
      setWarningsDismissed(false);
      setVersion(result.version);
      setSavedConfig(config);
      setSavedMessage(
        restart
          ? `The config is saved. ${name} restarted (${result.status.activeState}).`
          : "The config is saved. The changes have no effect until you restart the instance."
      );
      await refreshInstanceList();
      loadAirband(); // a (re)started process can answer the control-socket check now
      // The unit may still be settling (activating -> active/failed) -- keep the
      // sidebar's health badge for this instance updating for a few more seconds
      // instead of freezing on whatever snapshot the request above happened to catch.
      if (restart) pollBriefly();
    } catch (err) {
      if (nameRef.current !== name) return;
      if (err instanceof ApiError && err.status === 422 && err.body.errors) {
        setErrors(err.body.errors);
      } else if (err instanceof ApiError && err.status === 409) {
        setErrors([
          {
            severity: "error",
            code: "conflict",
            path: "$",
            message: `${err.message}. Your changes are still on this page, but they are not saved. Make a note of them, load the page again, then make the changes again.`,
          },
        ]);
      } else {
        setErrors([
          {
            severity: "error",
            code: "request-failed",
            path: "$",
            message: err instanceof ApiError ? err.message : "The panel could not save the config.",
          },
        ]);
      }
    } finally {
      if (nameRef.current === name) setPendingAction(null);
    }
  }

  // Saves, then asks the running process to live-apply whatever it safely can via its
  // dynamic_reload control socket instead of restarting. Only ever offered (see the
  // button below) when the *saved* config already has control_socket_path set, since
  // the currently-running process won't have it otherwise either.
  async function handleApplyLive() {
    if (!name || !config || pendingAction) return;
    if (
      !window.confirm(
        `Save the config and apply it to '${name}' without a restart? If a change needs a restart, the panel tells you.`
      )
    ) {
      return;
    }
    setPendingAction("apply-live");
    setErrors([]);
    setSavedMessage(null);
    setLiveApplyResult(null);
    try {
      const result = await api.applyConfigLive(name, config, { ifMatch: version ?? undefined });
      if (nameRef.current !== name) return;
      setWarnings(result.warnings);
      setWarningsDismissed(false);
      setVersion(result.version);
      setSavedConfig(config);
      setLiveApplyResult(result.liveApply);
      await refreshInstanceList();
      loadAirband(); // a (re)started process can answer the control-socket check now
    } catch (err) {
      if (nameRef.current !== name) return;
      if (err instanceof ApiError && err.status === 422 && err.body.errors) {
        setErrors(err.body.errors);
      } else if (err instanceof ApiError && err.status === 409) {
        setErrors([
          {
            severity: "error",
            code: "conflict",
            path: "$",
            message: `${err.message}. Your changes are still on this page, but they are not saved. Make a note of them, load the page again, then make the changes again.`,
          },
        ]);
      } else {
        setErrors([
          {
            severity: "error",
            code: "request-failed",
            path: "$",
            message: err instanceof ApiError ? err.message : "The panel could not apply the changes.",
          },
        ]);
      }
    } finally {
      if (nameRef.current === name) setPendingAction(null);
    }
  }

  // Runs the same validation a save would, without writing or restarting anything --
  // an early-warning convenience so the user can find problems before committing to
  // Save-and-restart, which interrupts live audio.
  async function handleCheck() {
    if (!name || !config || pendingAction) return;
    setPendingAction("check");
    setSavedMessage(null);
    setLiveApplyResult(null);
    try {
      const result = await api.validate(name, config);
      if (nameRef.current !== name) return;
      setErrors(result.errors);
      setWarnings(result.warnings);
      setWarningsDismissed(false);
    } catch (err) {
      if (nameRef.current !== name) return;
      setErrors([
        {
          severity: "error",
          code: "request-failed",
          path: "$",
          message: err instanceof ApiError ? err.message : "The panel could not check the config.",
        },
      ]);
    } finally {
      if (nameRef.current === name) setPendingAction(null);
    }
  }

  // Toggles the -j (JSON logging) flag on this instance's unit -- a panel-only,
  // non-.conf setting (see InstanceOptionsStore), so it's applied immediately
  // via its own endpoint rather than folded into handleSave. Like Save-and-
  // restart, changing it restarts the running process, so it gets the same
  // confirm-before-interrupting-audio treatment.
  async function handleToggleJsonLogging(next: boolean) {
    if (!name || jsonLoggingPending) return;
    if (!window.confirm(`Turn ${next ? "on" : "off"} JSON logs for '${name}'? The instance restarts, and the audio stops for a few seconds.`)) {
      return;
    }
    setJsonLoggingPending(true);
    try {
      await api.updateInstanceOptions(name, { jsonLogging: next });
      await refreshInstanceList();
      loadAirband(); // the unit was rewritten: it may run another binary now
      pollBriefly();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : "The panel could not change the JSON log setting.");
    } finally {
      setJsonLoggingPending(false);
    }
  }

  // Updates the systemd unit's User=/Group= -- a panel-only, non-.conf setting
  // (see InstanceOptionsStore), same restart-on-change contract as
  // handleToggleJsonLogging above. Passing "" for either field clears a
  // previously-set value back to unset (see extractInstanceOptionsPatch).
  async function handleUpdateServiceAccount(serviceUser: string, serviceGroup: string) {
    if (!name || serviceAccountPending) return;
    if (
      !window.confirm(`Change the service account for '${name}'? The instance restarts, and the audio stops for a few seconds.`)
    ) {
      return;
    }
    setServiceAccountPending(true);
    try {
      await api.updateInstanceOptions(name, { serviceUser, serviceGroup });
      await refreshInstanceList();
      loadAirband(); // the unit was rewritten: it may run another binary now
      pollBriefly();
    } catch (err) {
      window.alert(err instanceof ApiError ? err.message : "The panel could not change the service account.");
    } finally {
      setServiceAccountPending(false);
    }
  }

  if (loadError) {
    return (
      <div className="space-y-3 rounded border border-red-500/40 bg-red-500/10 p-4">
        <p className="text-red-300">{loadError.message}</p>
        <div className="flex gap-3 text-sm">
          {loadError.kind === "other" && (
            <button type="button" onClick={loadConfig} className="text-sky-400 hover:text-sky-300">
              Try again
            </button>
          )}
          <GuardedLink to="/" className="text-sky-400 hover:text-sky-300">
            Go to the overview
          </GuardedLink>
        </div>
      </div>
    );
  }
  if (!config) return <p className="text-slate-400">Loading…</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 max-w-full">
          <h1 className="break-words text-xl font-semibold lg:truncate text-slate-50" title={summary?.unit}>{name}</h1>
          {summary && (
            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-400">
              <HealthStatus state={summary.status.activeState} subState={summary.status.subState} />
              {summary.status.activeState === "active" && <span>Up {formatUptime(summary.status.activeEnterTimestamp)}</span>}
              {airband && <span className="text-xs text-slate-500">{buildLabel(airband)}</span>}
              {summary.pendingRestart && (
                <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 text-[11px] font-medium uppercase tracking-wide text-amber-300">
                  Restart necessary
                </span>
              )}
              <GuardedLink to="/stats" state={{ instanceName: name }} className="text-sky-400 hover:text-sky-300">
                Statistics
              </GuardedLink>
            </p>
          )}
        </div>
        {name && <InstanceActions name={name} />}
      </div>

      <AirbandBanner build={airband} />
      <ValidationBanner
        errors={errors.length > 0 ? errors : liveErrors}
        warnings={warningsDismissed ? [] : warnings}
        config={config}
        onJumpTo={(path) => setJumpTarget({ path, nonce: Date.now() })}
        onDismissWarnings={() => setWarningsDismissed(true)}
      />
      {prefillMessage && isDirty && (
        <div className="rounded border border-sky-500/40 bg-sky-500/10 p-3 text-sm text-sky-200">{prefillMessage}</div>
      )}
      {savedMessage && (
        <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">{savedMessage}</div>
      )}
      {liveApplyResult && <LiveApplyBanner name={name} outcome={liveApplyResult} />}

      <AirbandBuildProvider value={airband}>
        <ConfigEditor
          config={config}
          onChange={setConfig}
          jumpTarget={jumpTarget}
          onRevealSecret={revealSecret}
          persistPrefix={name && `instance:${name}`}
          after={
            name && (
              <>
              <InstanceServiceAccount
                name={name}
                serviceUser={summary?.serviceUser}
                serviceGroup={summary?.serviceGroup}
                controlSocketPathSet={summary !== undefined && savedConfig?.control_socket_path !== undefined}
                pending={serviceAccountPending}
                onSave={(user, group) => void handleUpdateServiceAccount(user, group)}
              />
              <InstanceLogs
                name={name}
                jsonLogging={summary?.jsonLogging ?? false}
                jsonLoggingPending={jsonLoggingPending}
                onToggleJsonLogging={(next) => void handleToggleJsonLogging(next)}
              />
              </>
            )
          }
        />
      </AirbandBuildProvider>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 bg-slate-950/95 px-4 py-2 backdrop-blur lg:-mx-6 lg:gap-3 lg:bg-slate-950/90 lg:px-6 lg:py-3">
        {liveErrors.length > 0 && (
          <button
            type="button"
            onClick={() => setJumpTarget({ path: liveErrors[0]!.path, nonce: Date.now() })}
            title={liveErrors[0]!.message}
            className="flex-shrink-0 text-sm text-red-300 underline decoration-dotted hover:text-red-200"
          >
            {liveErrors.length} error{liveErrors.length === 1 ? "" : "s"} to correct
          </button>
        )}
        {plan && <ChangePreview plan={plan} />}
        <div className="flex w-full flex-wrap gap-1.5 sm:w-auto sm:gap-2 lg:gap-3">
          <button
            type="button"
            disabled={pendingAction !== null}
            onClick={() => void handleCheck()}
            className={`${barButton} border border-slate-600 text-slate-200 hover:bg-slate-800`}
          >
            {pendingAction === "check" ? "Checking…" : compact ? "Check" : "Check config"}
          </button>
          <button
            type="button"
            disabled={pendingAction !== null}
            onClick={() => void handleSave(false)}
            className={`${barButton} bg-sky-600 text-white hover:bg-sky-500`}
          >
            {pendingAction === "save" ? "Saving…" : "Save"}
          </button>
          {savedConfig?.control_socket_path !== undefined && liveCapable && (
            <button
              type="button"
              disabled={pendingAction !== null}
              onClick={() => void handleApplyLive()}
              className={
                plan?.method === "restart"
                  ? `${barButton} border border-emerald-600/60 text-emerald-300 hover:bg-emerald-600/10`
                  : `${barButton} bg-emerald-600 text-white hover:bg-emerald-500`
              }
            >
              {pendingAction === "apply-live" ? "Applying…" : "Apply live"}
            </button>
          )}
          <button
            type="button"
            disabled={pendingAction !== null}
            onClick={() => void handleSave(true)}
            className={
              plan?.method === "live"
                ? `${barButton} border border-red-600/60 text-red-300 hover:bg-red-600/10`
                : `${barButton} bg-red-600 text-white hover:bg-red-500`
            }
          >
            {pendingAction === "restart" ? "Restarting…" : compact ? "Save & restart" : "Save and restart"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** The save bar's buttons: on a phone they share one row, evenly. */
const barButton = "flex-auto whitespace-nowrap rounded px-1.5 py-2 text-[13px] font-medium sm:px-2 sm:text-sm disabled:opacity-50 lg:flex-none lg:px-4";

/** Renders the result of the most recent "Apply live" click -- see handleApplyLive above. */
function LiveApplyBanner({ name, outcome }: { name: string | undefined; outcome: LiveApplyOutcome }) {
  if (outcome.attempted) {
    if (outcome.skippedRequiresRestart.length === 0) {
      return (
        <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
          All the changes are active in {name}.
        </div>
      );
    }
    const { needsRestart, retryable } = classifySkippedRequiresRestart(outcome.skippedRequiresRestart);
    return (
      <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-300">
        <p>
          {outcome.applied.length} change{outcome.applied.length === 1 ? " is" : "s are"} active in {name}.
        </p>
        {needsRestart.length > 0 && (
          <>
            <p className="mt-2">
              {needsRestart.length} change{needsRestart.length === 1 ? " needs" : "s need"} a restart:
            </p>
            <ul className="mt-1 list-inside list-disc">
              {needsRestart.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {retryable.length > 0 && (
          <>
            <p className="mt-2">
              {retryable.length} change{retryable.length === 1 ? " is" : "s are"} not active. To try again, select "Apply live":
            </p>
            <ul className="mt-1 list-inside list-disc">
              {retryable.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {outcome.applied.length > 0 && (
          <>
            <p className="mt-2 text-amber-300/70">Active changes:</p>
            <ul className="mt-1 list-inside list-disc text-amber-300/70">
              {outcome.applied.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
      </div>
    );
  }

  if (outcome.reason === "stock-rtl-airband") {
    return (
      <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
        The config is saved. Restart the instance to make the changes active. This rtl_airband version cannot apply changes live.
      </div>
    );
  }

  if (outcome.reason === "no-control-socket") {
    return (
      <div className="rounded border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
        The config is saved. Restart the instance to make the changes active. To apply changes live, set a control socket.
      </div>
    );
  }

  if (outcome.reason === "cooldown") {
    return (
      <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-300">
        The config is saved, but the changes are not active. Wait a few seconds, then try again.
      </div>
    );
  }

  return (
    <div className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
      The config is saved, but the panel could not apply the changes{outcome.detail ? ` (${outcome.detail})` : ""}. Restart the instance to make them active.
    </div>
  );
}
