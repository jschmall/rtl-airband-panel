import type { AirbandBuild } from "../api/client.js";

const FORK_URL = "https://github.com/jschmall/RTLSDR-Airband";

/** Explains what's limited when an instance doesn't run the jschmall fork; nothing for the fork itself. */
export function AirbandBanner({ build }: { build: AirbandBuild | null }) {
  if (!build || build.kind === "fork") return null;
  if (build.kind === "stock") {
    return (
      <div className="rounded border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-300" role="status">
        <p className="font-medium">
          This instance uses the standard rtl_airband{build.version ? ` (${build.version})` : ""}, not the{" "}
          <a href={FORK_URL} target="_blank" rel="noreferrer" className="underline">
            jschmall fork
          </a>
          .
        </p>
        <p className="mt-1 text-amber-200/90">
          Each change needs a restart. The Hardware page has no live data for this instance, and some settings have no effect.
        </p>
        <p className="mt-1 font-mono text-xs text-amber-200/70">{build.binary}</p>
      </div>
    );
  }
  return (
    <div className="rounded border border-slate-600 bg-slate-800/50 p-3 text-sm text-slate-300" role="status">
      <p>
        {build.basis === "not-runnable"
          ? `The panel could not run ${build.binary} to find its version.`
          : `The panel does not know if ${build.binary}${build.version ? ` (${build.version})` : ""} is the jschmall fork.`}{" "}
        All settings are available, but some can have no effect.
      </p>
    </div>
  );
}
