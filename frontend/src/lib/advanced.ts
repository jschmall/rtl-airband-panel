/** Whether a setting has a value of its own. An empty text or a cleared checkbox is the same as no value. */
export function hasSetting(value: unknown): boolean {
  return value !== undefined && value !== null && value !== "" && value !== false;
}

/** Same as hasSetting, for a checkbox that is selected when the key is absent: only false is a change. */
export function hasDefaultOnSetting(value: unknown): boolean {
  return value === false;
}

/** True if `path` is one of `keys` directly under `prefix`, or inside it. */
export function pathIsUnderKeys(path: string, prefix: string, keys: readonly string[]): boolean {
  if (!path.startsWith(`${prefix}.`)) return false;
  const key = /^[A-Za-z0-9_]+/.exec(path.slice(prefix.length + 1))?.[0];
  return key !== undefined && keys.includes(key);
}
