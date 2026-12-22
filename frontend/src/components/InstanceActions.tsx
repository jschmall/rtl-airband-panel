import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { api, ApiError } from "../api/client.js";
import { useInstanceList } from "../state/InstanceListContext.js";
import { RowActions } from "./RowActions.js";
import { inputClass } from "./styles.js";

const actionClass =
  "rounded border border-slate-700 px-3 py-2 text-sm lg:py-1.5 text-slate-200 hover:border-slate-500 hover:bg-slate-800 disabled:opacity-50";

/** Restart for one instance, with rename and delete in a menu (shown in its page header). */
export function InstanceActions({ name }: { name: string }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { refresh, pollBriefly } = useInstanceList();
  const [busy, setBusy] = useState<"restart" | "rename" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState(name);

  async function run(kind: "restart" | "rename" | "delete", fn: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `The panel could not ${kind} the instance.`);
    } finally {
      setBusy(null);
    }
  }

  function restart() {
    if (!window.confirm(`Restart '${name}'? The audio stops for a few seconds.`)) return;
    void run("restart", async () => {
      await api.restartInstance(name);
      await refresh();
      void pollBriefly();
    });
  }

  function rename() {
    const target = renameValue.trim();
    if (target === name) {
      setRenaming(false);
      return;
    }
    if (!window.confirm(`Change the name of '${name}' to '${target}'? The instance restarts, and the audio stops for a few seconds.`)) {
      return;
    }
    void run("rename", async () => {
      await api.renameInstance(name, target);
      setRenaming(false);
      if (location.pathname.startsWith(`/instances/${encodeURIComponent(name)}`)) navigate(`/instances/${encodeURIComponent(target)}`);
      await refresh();
    });
  }

  function remove() {
    if (!window.confirm(`Delete the instance '${name}'? This stops the audio and deletes its service and its config file.`)) return;
    void run("delete", async () => {
      await api.deleteInstance(name);
      navigate("/");
      await refresh();
    });
  }

  return (
    <div className="flex w-full flex-col gap-1 sm:w-auto sm:items-end">
      {renaming ? (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            aria-label={`New name for ${name}`}
            value={renameValue}
            autoFocus
            onChange={(e) => setRenameValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") rename();
              if (e.key === "Escape") setRenaming(false);
            }}
            className={`w-44 ${inputClass}`}
          />
          <button type="button" disabled={busy !== null || renameValue.trim() === ""} onClick={rename} className={actionClass}>
            {busy === "rename" ? "Renaming…" : "Rename"}
          </button>
          <button type="button" onClick={() => setRenaming(false)} className={actionClass}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <button type="button" disabled={busy !== null} onClick={restart} className={actionClass}>
            {busy === "restart" ? "Restarting…" : "Restart"}
          </button>
          {/* RowActions returns focus to its button on a press; the rename box takes it after that. */}
          <RowActions label={name}>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => {
                setRenameValue(name);
                setRenaming(true);
              }}
              className="text-sm text-slate-200 hover:text-slate-50 disabled:opacity-50"
            >
              Rename…
            </button>
            <button type="button" disabled={busy !== null} onClick={remove} className="text-sm text-red-300 hover:text-red-200 disabled:opacity-50">
              {busy === "delete" ? "Deleting…" : "Delete…"}
            </button>
          </RowActions>
        </div>
      )}
      {error && <p className="text-xs text-red-300">{error}</p>}
    </div>
  );
}
