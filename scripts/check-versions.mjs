// Makes sure that every file that holds the panel version has the same one,
// and that the newest CHANGELOG.md entry is for it.
import { readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");
const json = (name) => JSON.parse(read(name));

const lock = json("package-lock.json");
const found = {
  "package.json": json("package.json").version,
  "frontend/package.json": json("frontend/package.json").version,
  "package-lock.json": lock.packages[""].version,
  "package-lock.json (top level)": lock.version,
  "package-lock.json (frontend)": lock.packages.frontend.version,
  "Cargo.toml": read("Cargo.toml").match(/^\[workspace\.package\][^[]*?^version = "(.+?)"/m)?.[1],
  "CHANGELOG.md (newest entry)": read("CHANGELOG.md").match(/^## \[(.+?)\]/m)?.[1],
};
// Only the workspace's own crates have no `source` line in Cargo.lock.
for (const entry of read("Cargo.lock").split("[[package]]").slice(1)) {
  if (!/^source = /m.test(entry)) {
    found[`Cargo.lock (${entry.match(/^name = "(.+?)"/m)[1]})`] = entry.match(/^version = "(.+?)"/m)[1];
  }
}

const expected = found["package.json"];
const wrong = Object.entries(found).filter(([, version]) => version !== expected);
if (wrong.length > 0) {
  console.error(`package.json has version ${expected}, but these do not agree:`);
  for (const [name, version] of wrong) console.error(`  ${name}: ${version ?? "no version found"}`);
  process.exit(1);
}
