import type { InstanceSummary } from "../api/client.js";

export type StatusTone = "bad" | "warn" | "idle";

/** What an instance's row says in place of its frequency: one word, and how serious it is. */
export interface InstanceNotice {
  word: string;
  tone: StatusTone;
  /** Position in the list: 0 is most urgent. Undefined doesn't move the instance (it's only starting or stopping). */
  rank?: number;
}

/**
 * Null while an instance runs its saved config. Built from the instance list
 * alone: the live hardware readings would need every page to keep the control
 * sockets polled.
 */
export function instanceNotice(instance: InstanceSummary): InstanceNotice | null {
  switch (instance.status.activeState) {
    case "failed":
      return { word: "Failed", tone: "bad", rank: 0 };
    case "inactive":
      return { word: "Stopped", tone: "idle", rank: 2 };
    case "unknown":
      return { word: "Unknown", tone: "idle", rank: 2 };
    case "activating":
      return { word: "Starting", tone: "warn" };
    case "deactivating":
      return { word: "Stopping", tone: "warn" };
    case "active":
      return instance.pendingRestart ? { word: "Restart", tone: "warn", rank: 1 } : null;
  }
}

export const NOTICE_TEXT: Record<StatusTone, string> = {
  bad: "text-red-300",
  warn: "text-amber-300",
  idle: "text-slate-400",
};

function compareNames(a: InstanceSummary, b: InstanceSummary): number {
  return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

const NO_PROBLEM = 3;

/** The side panel's order: instances with a problem first, the worst at the top, then by name with numbers in order. */
export function sortByProblem(instances: readonly InstanceSummary[]): InstanceSummary[] {
  const rank = (i: InstanceSummary) => instanceNotice(i)?.rank ?? NO_PROBLEM;
  return [...instances].sort((a, b) => rank(a) - rank(b) || compareNames(a, b));
}
