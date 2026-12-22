import type { ReactNode } from "react";
import { Collapsible } from "./Collapsible.js";
import { hasSetting, pathIsUnderKeys } from "../lib/advanced.js";

/**
 * Settings that most configs leave alone, closed until someone wants them. The
 * title says how many have a value, so that closing it hides nothing by
 * surprise, and a jump to one of them (a validation error) opens it.
 */
export function Advanced<T extends object>({
  of,
  keys,
  pathPrefix,
  jumpTarget,
  children,
}: {
  /** What holds the settings: a device, a channel, an output… */
  of: T;
  /** The settings inside. */
  keys: readonly (keyof T & string)[];
  pathPrefix?: string;
  jumpTarget?: { path: string; nonce: number } | null;
  children: ReactNode;
}) {
  const count = keys.filter((k) => hasSetting(of[k])).length;
  const jump = jumpTarget && pathPrefix !== undefined && pathIsUnderKeys(jumpTarget.path, pathPrefix, keys);
  return (
    <Collapsible
      className="col-span-full"
      titleClassName="text-sm text-slate-300"
      openSignal={jump ? jumpTarget.nonce : undefined}
      title={
        <>
          Advanced
          {count > 0 && <span className="text-slate-400"> ({count} set)</span>}
        </>
      }
    >
      {children}
    </Collapsible>
  );
}
