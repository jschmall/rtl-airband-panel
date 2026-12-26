import { describe, expect, it } from "vitest";
import { cloneWithNewUiKeys } from "../src/lib/keys.js";
import { REDACTED_SECRET_PLACEHOLDER as DOTS } from "../src/lib/secrets.js";

// The panel never gives a copy the original's saved secret, so a copy must not
// show the dots that mean "a secret is saved".
describe("cloneWithNewUiKeys and masked secrets", () => {
  const channel = {
    freq: 151.1,
    outputs: [
      { type: "icecast", password: DOTS, _matchIndex: 0 },
      { type: "broadcastify_calls", api_key: DOTS, _matchIndex: 1 },
      { type: "file", rdio_scanner: { api_key: DOTS }, _matchIndex: 2 },
    ],
  };

  it("clears each masked secret in a copied output or channel", () => {
    expect(cloneWithNewUiKeys(channel.outputs[0])).toMatchObject({ password: "" });
    expect(cloneWithNewUiKeys(channel).outputs).toMatchObject([
      { password: "" },
      { api_key: "" },
      { rdio_scanner: { api_key: "" } },
    ]);
  });

  it("leaves the original masked", () => {
    cloneWithNewUiKeys(channel);
    expect(channel.outputs[0]).toMatchObject({ password: DOTS, _matchIndex: 0 });
  });

  it("keeps a secret that the user typed or revealed", () => {
    expect(cloneWithNewUiKeys({ type: "icecast", password: "typed" })).toMatchObject({ password: "typed" });
  });
});
