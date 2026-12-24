/**
 * Mirrors `REDACTED_SECRET` in crates/panel/src/secrets.rs -- GET /instances/:name
 * substitutes this exact string for Icecast passwords and rdio-scanner and Broadcastify Calls API keys, so
 * the frontend needs to recognize it to know a field is showing a placeholder rather
 * than a real (if short) secret. Must stay byte-for-byte in sync with the backend
 * constant; nothing enforces that automatically since the two packages don't share
 * a runtime dependency here.
 */
export const REDACTED_SECRET_PLACEHOLDER = "••••••••";
