# Contributing

Thanks for taking a look at rtl-airband-panel.

- [DEVELOPMENT.md](./DEVELOPMENT.md) covers building, testing, the code
  layout and how the important parts work. Read its "Constraints and
  priorities" section before changing the parser, validator or supervisor.
- [CLAUDE.md](./CLAUDE.md) holds the project's hard rules (originally
  written as agent instructions, equally binding for humans).

## Before you open a pull request

- Run `just check` and make sure that it passes. It does all the checks.
  [DEVELOPMENT.md](./DEVELOPMENT.md#building-and-testing) tells you which
  tools it uses.
- Commit the generated files with the change that caused them:
  - `cargo test` writes `frontend/src/generated`.
  - `scripts/build-wasm.sh` writes `frontend/src/generated/wasm`. Run it if
    you changed the source of the config parser or the validator.
- If you change the parser, add a round-trip test that uses a fixture.
  Remove real host names, mountpoints and passwords from fixtures.
- If you change the UI, include a screenshot.
- If you find a different bug during your work, open an issue for it.

## Versions and the changelog

Each commit increases the version by one patch number. These files contain
the version:

- `package.json` and `frontend/package.json`
- `package-lock.json`
- the workspace `Cargo.toml`
- `Cargo.lock`

Each new version has an entry in [CHANGELOG.md](./CHANGELOG.md) in the same
commit. Use the format of the other entries: `## [X.Y.Z] - date`, then
`Added`, `Changed` or `Fixed`.

To find the next version, look at `master` and at the open pull requests.
Do not use the highest tag, because many versions do not have a tag. Only
the owner makes tags.

## Submitting

- Open a pull request against `master`. Small, focused changes are easier
  to review than ones that bundle several unrelated things.
- Describe *why*, not just *what*. The constraints in DEVELOPMENT.md mean a
  change that looks obviously correct in isolation can still be wrong for a
  reason that isn't visible in the diff.
