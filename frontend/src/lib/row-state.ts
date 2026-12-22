/**
 * One choice for the config's two switches. `disable = true` makes rtl_airband
 * ignore the item; `enabled = false` (the fork's) loads it but leaves it off,
 * so it can be turned on without a restart.
 */
export type RowState = "on" | "standby" | "off";

export interface Switches {
  disable?: boolean;
  enabled?: boolean;
}

export function rowState({ disable, enabled }: Switches): RowState {
  return disable ? "off" : enabled === false ? "standby" : "on";
}

/**
 * The switches for a state. A key that isn't in the config stays out of it
 * unless the state needs it; `disable` goes again when it's no longer true.
 * Off leaves `enabled` alone: rtl_airband doesn't read it then.
 */
export function withRowState<T extends Switches>(item: T, state: RowState): T {
  const next: T = { ...item };
  if (state === "off") {
    next.disable = true;
    return next;
  }
  if (next.disable) delete next.disable;
  if (state === "standby") next.enabled = false;
  else if (next.enabled === false) next.enabled = true;
  return next;
}
