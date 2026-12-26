# Development

How rtl-airband-panel is put together, how to build and test it, and how
the parts that matter most work inside. For using and deploying the panel,
see [README.md](./README.md) and [DEPLOYMENT.md](./DEPLOYMENT.md); for the
pull-request process, [CONTRIBUTING.md](./CONTRIBUTING.md).
[CLAUDE.md](./CLAUDE.md) holds the project's hard constraints and
conventions (written as agent instructions, equally binding for humans).

## Layout

A Cargo workspace plus one npm workspace (the frontend):

| Part | What it does |
|---|---|
| [`crates/airband-config`](./crates/airband-config) | Hand-rolled libconfig tokenizer/parser/serializer and the JSON domain model (`devices` → `channels` → `outputs`, `mixers`). |
| [`crates/airband-validate`](./crates/airband-validate) | Semantic checks on the domain model, grounded in RTLSDR-Airband's own source. |
| [`crates/airband-supervisor`](./crates/airband-supervisor) | Everything that talks to RTLSDR-Airband from outside the process: systemd units, the fork's control socket, stats, journal logs, unit files, and `plan_change` (the live-apply-vs-restart prediction). |
| [`crates/panel`](./crates/panel) | The `rtl-airband-panel` binary: axum HTTP API, `/api/ws` push channel, SQLite stats history, auth and request guards, the instance service, the embedded frontend. |
| [`crates/airband-wasm`](./crates/airband-wasm) | `airband-validate` compiled to WebAssembly for live validation in the editor. |
| [`frontend`](./frontend) | React + Vite + Tailwind UI. Its config/validation types and constants are generated from the Rust crates. |
| [`vendor/RTLSDR-Airband`](https://github.com/jschmall/RTLSDR-Airband) | The fork, as a git submodule pinned to a release tag. Only the release build uses it. |
| [`packaging`](./packaging) | Release build (`Dockerfile`), `install.sh`, the udev rule and kernel-driver blacklist. |

```
.conf file  <──parse/serialize──>  domain model  <──validate──>  {errors, warnings}
                                        │                    (also in the browser via wasm)
                 panel: CRUD, systemd, control socket, stats, plan, serves frontend
                                        │
                                frontend (React UI)
```

RTLSDR-Airband itself is never linked in: it's a monolithic C++ program
with global state that calls `_Exit()` on config errors, so the panel only
controls it from outside (systemd, the control socket, the stats file or
HTTP endpoint, the journal).

## Building from source

Building takes a few minutes on a PC. A Raspberry Pi can build it too, but
slowly (think tens of minutes on a Pi 4, with at least 2 GB of RAM). This
builds only the panel; `rtl_airband` comes from your own install.

**1. Install the build tools.** On Debian, Ubuntu or Raspberry Pi OS:

```bash
sudo apt install build-essential git
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh   # Rust
```

You also need Node.js 20 or newer (check with `node --version`). It's
only used during the build; the panel itself doesn't need it.

**2. Build:**

```bash
git clone https://github.com/jschmall/rtl-airband-panel.git
cd rtl-airband-panel
npm ci
npm run build --workspace=frontend
cargo build --release -p rtl-airband-panel
```

**3. Install the program:**

```bash
sudo install -m 0755 target/release/rtl-airband-panel /usr/local/bin/
rtl-airband-panel --version
```

That's one file with everything built in. To run it as a service, follow
[DEPLOYMENT.md](./DEPLOYMENT.md). To build the full release tarball
(including `rtl_airband`) yourself, see
[Releases](#releases) below.

## Building and testing

You must have these tools:

- Rust 1.85 or newer, with the `wasm32-unknown-unknown` target
  (`rustup target add wasm32-unknown-unknown`)
- a C compiler, because the build compiles SQLite
- Node.js 20 or newer
- [just](https://just.systems)

Run all the checks before you open a pull request:

```bash
just check
```

It stops at the first check that fails. You can also run one check:

| Command | What it does |
|---|---|
| `just versions` | Makes sure that all the version numbers agree, and that the changelog has an entry |
| `just validator` | Makes sure that the browser validator is not older than its source |
| `just fmt` | Does a check of the Rust format |
| `just frontend` | Runs the frontend tests, the TypeScript check and the frontend build |
| `just clippy` | Runs clippy. A warning is an error |
| `just test` | Runs the Rust tests. They also write `frontend/src/generated` |
| `just types` | Runs the Rust tests, then makes sure that git has the TypeScript types that they wrote |
| `just wasm` | Makes sure that the browser validator compiles |

Release build (what users run):

```bash
npm run build --workspace=frontend   # must come first, see below
cargo build --release -p rtl-airband-panel
```

Nothing in the test suite touches real systemd or a real instances
directory: the Rust tests use a mock unit manager, temp directories, and
fake control-socket/stats servers. Frontend tests use Vitest + React
Testing Library in jsdom (`frontend/test/`, mirroring `frontend/src/`);
`tsc --noEmit` (part of `npm run build --workspace=frontend`) catches what
they don't. Whole pages render through `renderPage` in
`frontend/test/pages/harness.tsx` (router plus the app's providers),
with the api client mocked by `vi.mock`; see
`frontend/test/pages/InstanceEditPage.test.tsx`.

CI (`.github/workflows/ci.yml`) runs the same checks on GitHub.
Pull requests from the main repository do not go to GitHub, so CI sees their
changes only after the merge. Before the merge, use `just check`.

### Things that go stale silently

- **Release builds embed `frontend/dist` at compile time** (rust-embed).
  Build the frontend before `cargo build --release`, and rebuild the binary
  after any frontend change. Debug builds read `frontend/dist` from disk at
  runtime, which hides this during development.
- **`frontend/src/generated/*.ts`:** `cargo test` writes these files from the
  `#[derive(TS)]` types. The tool is ts-rs, and `.cargo/config.toml` sets the
  output folder. Commit the new files with the Rust change that caused them.
  If you do not, `just check` and CI fail. The UI imports the types through
  `frontend/src/types/config.ts`, which also adds the `type` tag of each
  output variant again.
- **`frontend/src/generated/wasm`** is the browser validator. Run
  `scripts/build-wasm.sh` after each change in the `src` folder of
  `airband-config`, `airband-validate` or `airband-wasm`. The script uses
  `wasm-bindgen`. To install it, run
  `cargo install wasm-bindgen-cli --version 0.2.129 --locked`.
  - The script also writes `sources.sha256`, with a checksum of each source
    file and of the result. If the checksums do not agree, `just check` and
    CI fail.
  - The checksums do not include the dependencies in `Cargo.lock`.
  - A new version number or a different compiler changes the bytes of the
    `.wasm` file. If the source did not change, do not commit a new file.

Never hand-edit anything under `frontend/src/generated`.

### Running the frontend with hot reload

```bash
# terminal 1: the panel, in mock mode, against some configs
cargo run -p rtl-airband-panel -- --instances-dir fixtures

# terminal 2: the frontend, with hot reload
npm run dev --workspace=frontend
```

Open `http://localhost:5173`. Vite proxies `/api/*` (including the
`/api/ws` WebSocket) to the panel at `http://127.0.0.1:3000` (override with
`VITE_API_PROXY_TARGET`). Point `--instances-dir` at a copy if you plan to
save. To check a built frontend without rebuilding the binary, pass
`--frontend-dist frontend/dist`.

### Screenshots

`scripts/screenshots/run.sh DATA_DIR` makes the images in `docs/screenshots/`.
`DATA_DIR` contains real instance configs and a `stats.db`, copied from an
installed panel. The `stats.db` must come from v0.6.51 or newer.

1. Remove passwords, API keys, private hostnames and Icecast mountpoints from
   the copied configs. The images show the configs as they are.
2. Install the npm packages: `npm ci`.
3. Install the browser: `npx playwright-core install chromium`.
4. Run `scripts/screenshots/run.sh DATA_DIR`.

Do not commit `DATA_DIR`. It contains private data.

The script does these tasks:

- It starts the panel in mock mode on a temporary copy of the data.
- It moves the history forward in full 5-minute buckets (`prepare-db.py`).
  The newest reading is then less than 5 minutes old.
- It sends the recorded hardware readings through fake control sockets
  (`fake-control-sockets.py`), on the `control_socket_path` of each config.
- It controls Chromium with `shoot.cjs`. The `playwright-core` version in
  `package.json` sets the Chromium version. To use a different browser, set
  `CHROMIUM` to its path.

## Releases

A release is a tarball per architecture,
`rtl-airband-panel-vX.Y.Z-linux-{amd64,arm64}.tar.gz`, holding both
programs (`bin/`), `install.sh`, the files it installs (`deploy/`), the
docs, the license files, and a `VERSIONS` file. Both programs are fully static (musl), so one
tarball runs on any Linux distribution of that architecture.

### Building one

```bash
git submodule update --init      # once, after cloning
scripts/build-release.sh amd64   # or arm64; output in dist/
```

It needs Docker with buildx. Building for the other architecture works
through QEMU (`docker run --privileged --rm tonistiigi/binfmt --install
arm64`) but is slow: about 25 minutes for arm64 on a 4-core x86 machine,
with the dependency layers already cached.
`packaging/Dockerfile` does the work in stages:

- **`airband-deps`**: Alpine with static libraries for everything
  rtl_airband links. speex and rtl-sdr-blog's librtlsdr have no static
  Alpine packages, so they're built from source at pinned versions.
  (libmirisdr-4 was too, until fork v7.1.0 took upstream v7.0.0's removal
  of the mirisdr driver.)
- **`airband`**: builds the submodule (exported with `git archive`, so the
  fork's version script reports the tag), runs its unit tests, and checks
  the binary has no dynamic dependencies. The fork's CMake isn't changed;
  the static link comes from the cache variables in the Dockerfile, which
  explains each one. One source patch is applied:
  `packaging/airband-static-drivers.patch`. The fork finds its input
  drivers with `dlsym()`, which can't work in a static binary, so the patch
  falls back to the drivers linked in. If a fork bump makes the patch fail
  to apply, the build stops there.
- **`frontend`**, **`panel`**: the frontend, then the panel with it
  embedded, for the musl target.
- **`licenses`**: `THIRD-PARTY-LICENSES`, the licenses of the Rust crates
  linked into the panel, generated by
  [cargo-about](https://github.com/EmbarkStudios/cargo-about) (installed in
  this stage only, at a pinned version; it isn't a dependency of the
  panel). `packaging/about.toml` lists the accepted licenses and
  `packaging/about.hbs` is the template. If a dependency update brings in
  a license that isn't listed, the build stops: check that the license is
  compatible with GPL-3.0 before adding it to `accepted`.

`scripts/build-release.sh` adds the license files to the tarball:
`LICENSE` (the panel, GPL-3.0), `THIRD-PARTY-LICENSES`,
`LICENSE.rtl_airband` (the fork's GPL-2.0 license), and `SOURCE.txt`, which
names the fork tag and commit the bundled `rtl_airband` was built from. The
static-drivers patch is included as `source/airband-static-drivers.patch`,
and the fork's full source (a `git archive` of the pin) as
`source/RTLSDR-Airband-<version>.tar.gz`.

`install.sh --build-rtl-airband` (or answering "build it here") builds from
that tarball on the target machine, dynamically linked against the
distribution's libraries, without the static-drivers patch. It installs the
build packages with apt or dnf after asking, passes the chosen `NFM`,
`RDIO_SCANNER`, `SOAPYSDR`, `PULSEAUDIO` and `PLATFORM` to CMake, checks the
binary's `Features:` line names each one requested, and records them in
`/usr/local/lib/rtl-airband-panel/rtl_airband.build`, so an upgrade
rebuilds with the same features (and skips the build when version and
features are unchanged). A failed build installs nothing. The installer does
not set `BROADCASTIFY_CALLS`. Its CMake default is on, but CMake leaves it out
if libcurl is not available.

Bundled rtl_airband has NFM, rdio-scanner, Broadcastify Calls and RTL-SDR support (no Mirics:
upstream v7.0.0 removed the driver); PulseAudio and SoapySDR are off (they need a sound server or runtime
plugins, neither of which fits a static binary).

### Publishing

The Release workflow (`.github/workflows/release.yml`) builds both
architectures on GitHub's runners for every `v*` tag push and keeps the
tarballs as workflow artifacts. Nothing is published automatically. To
publish, run the workflow by hand (Actions → Release → Run workflow) with
the tag. That creates the GitHub release from the tarballs and their
`.sha256` files, with that version's CHANGELOG entry as the notes.

### Bumping the bundled fork

The submodule is always pinned to a fork release tag:

```bash
git -C vendor/RTLSDR-Airband fetch --tags
git -C vendor/RTLSDR-Airband checkout vX.Y.Z
git add vendor/RTLSDR-Airband
```

Commit that on its own, with the usual version bump and a CHANGELOG entry
naming the old and new fork versions. In the same pass, check the fork's
changes for:

- new config settings (they're kept as unknown settings until the panel
  models them);
- new CMake options or libraries (`packaging/Dockerfile`);
- changes to `src/input-common.cpp` (the static-drivers patch).

Then run `scripts/build-release.sh amd64` and check its unit tests pass.

## How it works

### Config files

- **Parsing.** `airband-config` tokenizes and parses libconfig into an AST
  that keeps each value's literal text and assignment operator, then maps
  it to the domain model. Float frequencies are MHz and integer ones Hz,
  following RTLSDR-Airband's `parse_anynum2int()`; the model stores Hz.
- **Writing.** Saves serialize the domain model back to a canonical layout
  (two-space indent, one setting per line) and replace the whole file
  atomically (temp file + rename), after copying the old one to
  `.backups/<name>/` (last 10 kept). Comments are not kept; that's a
  deliberate decision, and changing it is a parser change that needs
  round-trip tests.
- **Unknown settings.** Anything the domain model doesn't know is kept in
  `unknown_settings` (as AST) on the group it appeared in and written back
  verbatim, after the group's known scalar fields. The validator lists
  them as warnings (`unknown-setting-preserved`; `squelch` gets
  RTLSDR-Airband's own deprecation message).
- **Versions.** Each file's version (ETag) is a 16-hex-digit SHA-256 prefix
  of its text; saves with a stale `If-Match` are refused with 409.
- **Secrets.** Icecast passwords, rdio-scanner API keys and Broadcastify
  Calls API keys are replaced by `••••••••` in every API response and restored from disk when a client
  sends the sentinel back. Restoration runs on the request JSON before
  decoding, pairing outputs by the frontend's `_matchIndex` hint (load-time
  position, `-1` for a duplicate), channels by frequency, mixers by name.

### Instances and systemd

- An instance is `<name>.conf` in the instances directory and `<name>.service`
  in systemd, basenames matching exactly. Names are `[A-Za-z0-9_-]{1,64}`,
  minus a few reserved words that would shadow API routes.
- Systemd access goes through the `UnitManager` trait
  (`crates/airband-supervisor/src/systemd.rs`): `MockUnits` (records calls,
  the default) or `SudoSystemctl`, which runs `sudo -n systemctl ...` and
  `sudo -n journalctl ...`. `-n` makes a missing sudoers rule fail cleanly
  instead of prompting.
- **The argv is pinned to the sudoers file.** sudo matches arguments
  literally, so `SudoSystemctl` issues exactly what
  [`deploy/rtl-airband-panel.sudoers`](./deploy/rtl-airband-panel.sudoers)
  allows, and the `argv_matches_sudoers_rules` test pins the two together.
  Change both or neither.
- **Prefix scoping.** With `RTL_PANEL_SUDO_UNIT_PREFIX` set, the adapter
  refuses in-process to touch any unit not named `<prefix>...service`, and
  the sudoers glob should match. A mismatch fails closed on one side or the
  other, never open.
- **Status runs without sudo.** Every `sudo` invocation writes its own PAM
  session-open/close and audit lines to syslog, and status is polled every
  few seconds. `systemctl show` is read-only and needs no root, so all units'
  status comes from one plain `systemctl show unit1 unit2 ... --timestamp=utc`
  call. Everything else stays on `sudo -n`, including `journalctl`, because
  the panel's account isn't in `systemd-journal`.
- Generated unit files (`unit_file.rs`) run `rtl_airband -F -e [-j] -c
  <conf>` with `Restart=no` (an exit means misconfiguration or device
  failure), and `User=`/`Group=` from the instance's options or
  `RTL_PANEL_DEFAULT_SERVICE_USER`/`_GROUP`.

### Live apply and the change preview

The fork's control socket (`AF_UNIX`, one JSON object per line, same-UID
peers only) accepts `reload_diff`, which re-reads the `.conf` and applies
what it can. `plan_change` (`crates/airband-supervisor/src/plan.rs`)
predicts the outcome before anything is written, by mirroring the fork's
`compute_and_apply_diff()`:

- Only non-disabled devices, channels and mixers count. Device or mixer
  count, driver type or mode changes need a restart.
- Channels are compared by the fork's identity signature: every setting
  except `enabled`, rendered in source order, with floats formatted as C++
  `%g` (6 significant digits). The longest common prefix stays; the tail is
  torn down and re-created, within the device's channel capacity (startup
  channel count + `reserve_channels`, from the config the process was
  *started* with). Integer `5006` and string `"5006"` are different
  signatures to the fork, so a canonicalizing save can re-create channels.
- `centerfreq` and `sample_rate` are compared as the fork parses them
  (float MHz truncated, not rounded, to Hz). `gain`, `bandwidth` and
  `correction` are re-applied whenever present.
- `auto_ppm` (fork v6.6.0, `plan_auto_ppm`): the fork sets a device up for
  it only if the key is present at startup, true or false. Adding the key
  to a device that started without it needs a restart (even as false);
  after that, an on/off change is live (removing the key means off), and
  turning it off re-applies the configured correction. A change to
  `auto_ppm_interval`/`_max_ppm`/`_max_step`/`_min_voters`/`_deadband_hz`
  (the last two from fork v7.3.0; compared with defaults
  filled in, against the *started* config) needs a restart. While it's
  on, an unchanged `correction` is left to auto_ppm; a changed one is
  applied and becomes its new base.

It also classifies as restart-required what `reload_diff` drops without
reporting:

- **Changes outside its scope:** every global setting, a mixer's outputs
  and filters, device serial/buffers/`buffer_size`/`reserve_channels`,
  and so on. (The fork reads `buffers` and `buffer_size` only when a
  device's RX thread starts.)
- **Setters a driver doesn't implement** (ENOTSUP): mirisdr (builds older
  than upstream v7.0.0 only) has no live gain, bandwidth or correction; soapysdr has no live correction and
  refuses live sample-rate changes.
- **Non-integer `correction`/`bandwidth`,** which `reload_diff` reads with
  the frequency rule and would apply a million times too large.
- **Edits smaller than the `%g` signature can see.**

Values rtl_airband reads identically (`dest_port` as int or string) are
treated as equal outside channel signatures.

**Baselines.** `.running/<name>.started.conf` and `.applied.conf` record
what the process loaded at its last (re)start and after its last complete
live apply. The panel writes them on start/restart/create/rename, and on
the first overwrite of an instance with no record if nothing was pending
(the replaced file is then the best evidence of what's running).

**Pending restart** is set when a file is written, and cleared by a
restart, or by a live apply only when `reload_diff` skipped nothing *and*
the plan found nothing restart-only.

### Stats

RTLSDR-Airband rewrites its `stats_filepath` (Prometheus text format)
every `stats_update_interval` seconds (default 15), so the file only holds
the latest snapshot. The panel polls each instance on
`RTL_PANEL_STATS_POLL_INTERVAL_MS`:

- **Source.** It reads the fork's `stats_http_address:port` endpoint when
  set (no file permissions needed), otherwise the file.
- **Change detection.** A file whose mtime hasn't changed is skipped, so a
  stopped instance doesn't add duplicate rows.
- **Limits.** 5 MB size cap and 5 s timeout per read: `stats_filepath` comes
  from the config unchecked.

Samples go into SQLite (`stats_db.rs`). The layout exists to keep disk writes
low, because this runs next to rtl_airband, which loses audio when the disk is
busy:
- **Tables.** `series(id, instance, metric, labels, last_seen)` interns each
  series once (labels as sorted-key JSON). `sample_chunks(bucket, series_id,
  data)` holds one packed row per series per 5-minute bucket, keyed
  `WITHOUT ROWID` with the bucket first and no other indexes, so writes append
  at one end and pruning deletes from the other. `instance_last_poll` lets a
  cold read find an instance's newest poll.
- **Writes are held in memory** and written in one transaction when a poll
  enters a new bucket, on prune, and on shutdown; hardware readings go the same
  way. Readers merge what's held with what's stored, so nothing looks delayed.
  A crash loses up to one bucket of chart history.
- **Timestamps are stamped to the second.** All of a poll's series share one
  `ts`, and the Stats page's squelch line joins three metrics on it exactly.
- **The chunk format** (`stats_chunk.rs`) is self-delimiting frames, so a flush
  partway through a bucket appends with `CAST(data || excluded.data AS BLOB)`
  (`||` alone returns TEXT). Values come back bit-exact: every poll stays
  visible, and an unchanged value costs a byte.
- **Layout changes replace the file.** `PRAGMA user_version` holds the schema
  version. An older file with a `samples` table is replaced by a new one
  holding just `events`, `summary_baselines` and `hardware_samples`; converting
  or vacuuming in place would be gigabytes of I/O.
- **Measuring.** `cargo run --release -p rtl-airband-panel --example
  stats_load -- --db FILE --phase day` replays prod's load through `StatsDb`
  and reports bytes written and read. Run it before and after storage changes.
- **Relabeled channels keep their history.** When a channel's label is
  added or edited, its exact label set changes. If exactly one series at
  the same frequency stopped reporting, the new label set takes over that
  series instead of starting a new one.
- **Pruning** deletes buckets (and error-log events) older than the retention
  window, and series not heard from since then, on its own interval. It never
  vacuums: freed pages are reused, so the file settles at a steady size.
  `last_seen` is written at prune rather than every flush, since it rewrites
  the whole small table.
- **Overview counter zero points.** On every panel restart or live apply
  (`RestartObserver` on `InstanceService`), `StatsService::mark_baseline`
  saves the instance's latest poll in `summary_baselines`. The Overview
  totals subtract it. A poll whose CPU time or any summed counter went
  backwards means a new process: the saved values are cleared (`set_at`
  stays, for the "since" hint). A series missing from the baseline is
  matched by `(metric, freq)` when that's unambiguous, so a channel
  relabelled in a live apply keeps its zero point.

### Compact layout

Below `lg:` (1024px) the frontend switches to the phone layout. Classes do
most of it; `useCompact()` / `useNarrow()` (`frontend/src/lib/use-media.ts`)
cover what needs different markup, at the same widths as `lg:` and `sm:`.
- `AppShell` shows `TabNav` (bottom tabs, or a left strip with Tailwind's
  `landscape:`) instead of the `Rail`, which becomes the instances-only
  drawer. `<main>` keeps its place in the tree across the switch, so turning
  the screen doesn't remount a page with unsaved edits.
- `RowActions` puts a row's actions inline or behind ⋯; `OffBadge` shows the
  state the menu hides.
- `sectionCardClass` / `nestedCardClass` (`components/styles.ts`) turn the
  editor's nested boxes into full-width bands: each level's negative margin
  undoes its parent's `px-4`, so keep the two in step.
- In a field grid, span a whole row with `col-span-full`. `col-span-2` adds
  an implicit second column to a one-column grid, which is what made fields
  overlap.

### Side panel width

`SidePanel` (`components/layout`), above `lg:` only. The automatic width is
CSS: the `Rail` is positioned absolutely, so only `RailSizer`'s hidden rows
(one per instance, filtered out or not) give the panel a width, between
256px and 25%. When a list row's contents or padding change, change
`RailSizer` / `InstanceLabelSizer` with them. A dragged width is kept in
localStorage (`lib/side-panel-width.ts`) and limited to 50% in CSS, so a
smaller window doesn't overwrite it.

### Error log

`crates/panel/src/events.rs`; rows in stats.db's `events` table.
Producers:
- **Restart markers**: `EventLog` is a `RestartObserver`, registered
  before `StatsService`. Before writing a marker it flushes held-back
  counter increases, so they sort before it.
- **systemd**: `unit_watcher` compares `all_health()` every 5 s, always,
  not only while a client is connected. The rules are in
  `unit_change_events`. A start-time change within 30 s of a panel restart
  isn't "unexpected".
- **Counters**: `StatsService::record_poll` returns each summed counter's
  increase over the previous cached poll. The poller keeps that cache
  when a stats file is unchanged. `EventLog::counter_poll` writes at most
  one event per (instance, metric) per minute.
- **Journal**: `journal_watcher` keeps one `follow_logs(name, 0)` per
  instance: the same sudoers-allowed `journalctl -f` argv as the log
  viewer, so no sudoers change. Ended streams reopen with backoff (5 s up
  to 5 min), and lines in the gap are missed. `airband_supervisor::classify_log_line`
  trusts `-j` levels and keyword-matches the rest (`heuristic: true` in
  the event's detail).

Acknowledging is a single event id in stats.db (`events_ack`), so every
browser agrees. Entries up to it stay stored but are left out of the
Errors page (restart markers included) and the sidebar count. The id never
moves back and never passes the newest event. The client sends the newest
id it has loaded, so an event that arrives meanwhile stays unacknowledged.
The Hardware page's recent-problems reading ignores it. The per-browser
`rtl-panel:errors-seen-id` only drives the "new since you last looked" bar.

### Hardware page

`crates/panel/src/hardware.rs` builds one `HardwareSnapshot` across all
instances.

Each instance's config gives the device list: non-disabled devices and
channels, indexed the way rtl_airband indexes them. Where the instance has
`control_socket_path`, the panel queries the fork's read-only `status`
command (v6.4.0+, `ControlSocketClient::status`, timeout capped at 2 s)
and overlays the live readings.

Derived figures:
- **Headroom** is `-peak_dbfs`.
- **Noise floor** is the median of the enabled, tuned frequencies' noise.
- **Frequency error** is the median ppm (`freq_offset_hz / freq`) over
  frequencies that have had a transmission.
- **Suggested correction** is `correction - error`, rounded. It's only
  given for ppm drivers (mirisdr's correction is in Hz), and not while
  auto_ppm is active: `freq_offset_hz` keeps samples from before its last
  step, so the suggestion would fight it.
- **auto_ppm** (fork v6.6.0+): the status reply's per-device `auto_ppm`
  object (null without the key) becomes `SdrHealth.autoPpm`, next to
  `configCorrection` and `autoPpmConfigured` from the config. Fork v7.3.0
  adds `minVoters` and the last evaluation's `deadbandPpm`, both null from
  older builds. `residualPpm` stays null during a hold such as
  `1 voter, need 2`, so the UI shows `reason` rather than "measuring". The UI's
  "Save to config" link opens the editor with `?device=n&correction=N`,
  which puts N into the unsaved draft, so it goes through the normal
  change preview and save.
- **Counter rates** come from the previous snapshot, kept per instance and
  device. A counter that goes backwards (restart) gives no rate.

Instances that aren't live keep their config view, and carry a `reason`:
`no-control-socket`, `not-running`, `unsupported` (older binary),
`unreachable`, `protocol-error` or `config-error`.

Every snapshot also records each live SDR's headroom, noise floor,
frequency error and gain in the stats DB (`hardware_samples`, pruned with
the stats retention). With nobody watching, the panel still takes a
snapshot every `RTL_PANEL_HARDWARE_BACKGROUND_POLL_INTERVAL_MS` (15 s; 0
turns it off), so the history covers time nobody had the page open. Those
background readings sample the ~1 s peak window every 15 s, so they can
miss a short burst; the clipping counter doesn't.

The frontend page (`pages/HardwarePage.tsx`) opens its own `/api/ws`
connection and subscribes. It falls back to polling `GET /api/hardware`
every 2 s. It seeds its 5-minute history for the sparklines and gain
advice from `GET /api/hardware/history`, then appends each snapshot.
Instance names link to the editor, and SDR titles to
`/instances/:name?device=n`, which opens and scrolls to that device.
`n` is `SdrHealth.configIndex` (the position in the config's `devices`),
not `index` (which skips disabled devices).

How the fork measures:
- **ADC peak.** The largest |I|/|Q| over the last ~1 s of input, relative
  to full scale.
- **Carrier offset.** The power-weighted phase increment of each channel's
  FFT bin output while squelch is open, minus the rotation of a carrier
  exactly on frequency.

The offset estimate reads AM signals slightly low: the window weights the
sidebands unevenly. At 2+ Msps that's about 3%. At very low sample rates
(narrow FFT bins, e.g. 240 kHz) it can be 25%. Details are in the fork's
CLAUDE.md, item 43.

### HTTP API and live updates

The REST API is what the TypeScript backend served (same routes, shapes
and status codes; see `crates/panel/src/http/mod.rs`), plus:
- `POST /api/instances/:name/plan`;
- a `plan` field on save and apply-live results;
- `frequencies` and `devices` (each enabled SDR's `serial` and
  `centerFreqHz`, the latter absent on a scan device) on each instance in
  the list;
- `GET /api/hardware` (a `HardwareSnapshot`, see below);
- `GET /api/hardware/history?windowMs=` (a `HardwareHistory`: each SDR's
  recorded readings from the last `windowMs`, default 5 minutes, at most a
  day);
- `GET /api/instances/:name/airband` (an `AirbandBuild`, see
  "Fork or stock rtl_airband" below);
- `GET /api/events?instance=&before=&limit=` (the error log, newest first,
  `before` an event id to page back, plus `acknowledgedId`; see "Error log"
  above);
- `POST /api/events/acknowledge` with `{"through": id}` (returns
  `acknowledgedId`).

Errors are `{ error }` with 400/404/409/422 (with `errors`)/502 (failed
systemd command, with `exitCode` and `stderr`).

`/api/ws` sends `hello`, then:
- `health` snapshots whenever a unit's status changes (checked every 5 s
  while anyone is connected);
- `instance-changed` after any mutation;
- `stats-summary` (the Overview counters) whenever they change, and right
  after a restart or live apply resets them;
- `event` (one error-log entry) as each is recorded;
- `events-acknowledged` (`{id}`) when the error log is acknowledged;
- `hardware` (a `HardwareSnapshot`) every `RTL_PANEL_HARDWARE_POLL_INTERVAL_MS`,
  only to clients that sent `{"type":"subscribe","topic":"hardware"}`. A new
  subscriber gets a frame right away. While nobody is subscribed, the
  watcher only takes the slower background snapshots, which are recorded
  and not sent.

A client that falls behind is disconnected, so it reconnects to fresh
state. The frontend merges `health` in place, refetches on
`instance-changed`, and falls back to 20 s polling without the socket.

Logs stream over SSE (`/api/instances/:name/logs/stream`, `journalctl -f`
underneath, a `: ping` comment every 15 s, a named `stream-error` event
on failure). Responses are gzip/brotli-compressed, except the SSE stream.

### Fork or stock rtl_airband

The panel soft-locks fork-only features on instances that don't run the
jschmall fork. `crates/panel/src/airband.rs` and
`airband_supervisor::binary` decide what an instance runs:
- **Which binary:** the one its unit's `ExecStart=` names, else
  `RTL_PANEL_RTL_AIRBAND_BIN`.
- **Fork:** `-v` prints a `Features: fork ...` line (fork v6.5.0+), or the
  version is a fork release that predates that line (`LEGACY_FORK_TAGS`:
  v6.3.0, v6.3.1, v6.4.0). Upstream has since tagged its own v6.3.0 and
  v6.3.1, so a bare v6.3.x from a stock build is read as the fork too;
  that only loosens locks.
- **Fork, by control socket:** for any other result, an instance whose
  control socket answers `status` (only the fork has one).
- **Stock:** a plain release version without the line. Upstream uses
  v6.x too, so a version number alone can't identify the fork.
- **Unknown:** anything else, e.g. `v6.2.0-45-g…`, which could be an
  older fork source build. Unknown locks nothing.

What depends on it:
- **Validation:** `airband_validate::validate_config_for(config,
  Some(features))` (and the wasm `validate_for`) adds `needs-fork-feature`
  issues:
  - an error for a `mixer_remote` output, which stock won't start with;
  - warnings for settings stock ignores;
  - on a fork build, `device-driver-not-built` errors for a device whose
    optional driver isn't on the Features line (`mirisdr` on v7.1.0+,
    `soapysdr` on the bundled build). Legacy fork releases can't say, so
    `legacy_fork_features` assumes both drivers.
- **Saving:** saves and checks use the instance's build; creating an
  instance uses the configured binary.
- **Apply live:** on a stock build, apply-live skips the socket (reason
  `stock-rtl-airband`), and the UI hides the button.
- **JSON logging:** turning it on for a stock build is refused.
- **Editor:** fields take `requires="<feature>"` (`Field`, `BoolField`)
  and read the build from `AirbandBuildContext`. A field whose feature is
  missing is marked "needs the fork" and disabled unless it already holds
  a non-default value, so that value can be cleared.

Feature names are the fork's: `control_socket`, `device_status`,
`reserve`, `mixer_remote`, `send_tx_tags`, `stats_http`, `json_log`,
`post_write_script`, `auto_ppm` (v6.6.0), `usb_chunk_sizing` (v7.2.0:
rtlsdr USB transfers sized to the sample rate, and the `buffer_size`
device key), `auto_ppm_voting` (v7.3.0: the `auto_ppm_min_voters` and
`auto_ppm_deadband_hz` device keys), plus build components
(`rdio_scanner`, `broadcastify_calls`, `soapysdr`, `pulseaudio`, `nfm`; `mirisdr` until upstream
v7.0.0 removed the driver). `fork` itself covers small fork-only
settings such as UDP `bit_depth`.

### Security

- **Auth.** Optional HTTP Basic auth, required when bound to a non-loopback
  address unless `--allow-unauthenticated`. `/api/health` is exempt.
- **Origin check.** State-changing requests and WebSocket upgrades must
  have no `Origin` or one matching `Host`.
- **DNS-rebinding guard.** A loopback-bound panel only answers loopback
  `Host` names plus `RTL_PANEL_ALLOWED_HOSTS`.
- **Rate limits** per client IP: 300/min overall, 60/min per mutating
  route.
- **Security headers.** helmet-equivalent, minus HSTS and
  upgrade-insecure-requests (plain-HTTP LANs), with `'wasm-unsafe-eval'`
  for the browser validator.
- **Request IDs.** Every response carries an `x-request-id`, which also
  tags the audit log line for mutating actions.

## Panel state files

All under the instances directory:

| File | Purpose |
|---|---|
| `<name>.conf` | The instance's config |
| `.backups/<name>/` | Previous versions, last 10 |
| `.pending-restarts.json` | Instances whose saved config isn't running yet |
| `.instance-options.json` | Per-instance panel settings: JSON logging, service user/group |
| `.running/<name>.{started,applied}.conf` | Live-apply baselines (above) |

The first three files have the same format the TypeScript backend used.

## Constraints and priorities

The hard rules are in [CLAUDE.md](./CLAUDE.md). The ones that shape most
changes:

- RTLSDR-Airband parses its config once at startup into fixed-size arrays.
  Only what `reload_diff` applies can change live; `plan_change` must
  classify everything else, including what `reload_diff` silently ignores,
  as restart-required. The panel never sends SIGHUP.
- FFT bin assignment depends on a device's `centerfreq`, `correction` and
  `sample_rate`; moving one channel can affect bin occupancy for the whole
  device.
- One systemd unit per instance, and a write only ever restarts that one.
- Every write fails closed: nothing touches disk or systemd until
  validation passes.

In priority order:
1. Parser/serializer round-trip fidelity (`airband-config`), the
   highest-risk component.
2. Semantic validation (`airband-validate`).
3. API and supervision (`panel`, `airband-supervisor`).
4. The frontend, which renders the JSON model and never touches libconfig.

## Tests worth knowing about

- `crates/airband-config/tests/parity.rs` and
  `crates/airband-validate/tests/parity.rs` replay the old TypeScript
  implementation's output for 115 inputs (`tests/golden/`, recorded before
  it was removed in v0.4.111). They're frozen: don't regenerate them, and
  add new cases as ordinary tests.
- `crates/airband-supervisor/tests/plan.rs` covers the live-apply
  prediction scenario by scenario.
- `crates/panel/tests/api.rs` drives the router end to end: auth, guards,
  plans and baselines against a fake control socket, the WebSocket.
- Every parser change needs a fixture-based round-trip test. Fixtures in
  [`fixtures/`](./fixtures) must be sanitized (no real hostnames,
  mountpoints or credentials).
- UI changes are checked with screenshots in a real (headless) browser,
  not just a type check.
