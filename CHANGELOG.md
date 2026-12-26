# Changelog

All notable changes to this project are documented here. Format loosely
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this
project doesn't publish to a registry, so versions are tracked via git tags
(`vX.Y.Z`) rather than npm releases. Versions before 0.3.0 predate this file.

## [0.6.95] - 2026-12-26

### Security

- **The `serde_json` library changes from 1.0.154 to 1.0.157.** This corrects three published
  security problems: RUSTSEC-2026-0649, RUSTSEC-2026-0650 and RUSTSEC-2026-0659.
- **A special request cannot stop the panel.** Before, a request with special nested JSON stopped
  the full program (RUSTSEC-2026-0650). If the panel has a password, only a user with the password
  could do this. If it does not, each computer that can connect to the panel could do this.

## [0.6.94] - 2026-12-26

### Changed

- The `serde` libraries change from 1.0.229 to 1.0.230. The author withdrew version 1.0.229 because
  it caused build problems with Rust 1.70 and earlier. It was not a security problem.

### Fixed

- **A copied output does not show dots for a password that it does not have.** The password or the
  API key of the copy is now empty, and you can see that you must type it. This applies to Icecast,
  Broadcastify Calls and rdio-scanner, and to copies of a channel, a device or a mixer.
- **A normal stop does not add a warning to the Errors page.** Without JSON logs, the page showed
  "Disabling device outputs" each time that an instance stopped or restarted.

## [0.6.93] - 2026-12-26

### Added

- **`just check` runs all the checks with one command.** Run it before you open a pull request. It
  does the checks of CI, and these two new checks. CI also does them now.
  - All the version numbers agree, and the changelog has an entry for the version.
  - The browser validator is not older than its Rust source. Before, a change to the validator
    without a new build did not cause an error.

### Changed

- The rules for contributors tell you how to find the next version number: look at `master` and at
  the open pull requests, not at the highest tag. Only the owner makes tags.

## [0.6.92] - 2026-12-26

### Changed

- **The bundled rtl_airband changes from fork v7.7.0 to v7.9.0.** The panel already has all the new
  settings: `ppm_reference` (0.6.88) and the `broadcastify_calls` output (0.6.90).
  - A channel can stay out of automatic correction (v7.8.0).
  - An output can send calls to Broadcastify Calls (v7.9.0). The prebuilt rtl_airband has this
    function. If you build rtl_airband with the installer, it has the function when libcurl is
    available. There is a new CMake option, `BROADCASTIFY_CALLS`, but no new library.
  - rtl_airband writes a log line and a counter if an output stops all outputs for 100 ms or
    longer (v7.9.0).
  - Uploads to rdio-scanner now start if the first `rdio_scanner` output is added live (v7.8.0).

## [0.6.91] - 2026-12-26

### Added

- **The Errors page shows which output is too slow.** RTLSDR-Airband v7.9.0 and later write a log
  line if an output stops all outputs for 100 ms or longer. The page shows this line also if the
  instance does not have JSON logs. For each output, it adds a maximum of one entry in a minute.
  The entry has a link to the steps that correct the problem.
- The Statistics page shows how frequently an output was too slow, if the value is more than 0.
- **Broadcastify Calls results.** The Statistics page shows the number of calls that rtl_airband
  sent, and the number that failed. It shows only the values that are more than 0. The Errors page
  shows the failures and how to correct them.

### Changed

- The help for "Outputs are too slow" tells you that audio is lost only after 125 ms.

## [0.6.90] - 2026-12-24

### Added

- **Broadcastify Calls outputs** (`broadcastify_calls`). The panel opens, shows and saves configs
  that have this output type. Before, it refused to open them. The editor offers the type only if
  the rtl_airband version of the instance has it, and only for a channel that is not a scan channel.
- The panel shows an error for each setting of this output that stops the start of rtl_airband.

### Security

- The panel shows the API key of a Broadcastify Calls output as dots, as it does for the other
  passwords and keys.

## [0.6.88] - 2026-12-24

### Added

- **A channel can stay out of automatic correction** (`ppm_reference`, fork v7.8.0 and later).
  The setting is **Use for automatic correction**, in the Advanced settings of a channel. The
  editor shows it only if the device has automatic correction and the rtl_airband version of the
  instance supports it.
- The panel shows an error or a warning if too few channels remain for automatic correction. It
  shows an error if a scan channel has `ppm_reference`, because rtl_airband cannot start with it.

### Changed

- The guide section about automatic correction uses Simplified Technical English.

## [0.6.87] - 2026-12-24

### Changed

- The "Apply live" picture in the README and the user guide shows the current panel design.
- `serde_json` is now a development dependency of `airband-config`. Only the tests and an
  example of that crate use it.

## [0.6.86] - 2026-12-23

### Fixed

- **The screenshot script finds its browser on each computer.** `scripts/screenshots/run.sh`
  had a fixed path to one Chromium version and used `playwright-core` from the `npx` cache.
  `playwright-core` is now a development dependency with a pinned version, and it gives the
  path of its Chromium. `CHROMIUM` can still set a different browser. The script does not use
  `PLAYWRIGHT_CORE` now.
- `scripts/screenshots/shoot.cjs` uses the page texts and layout of v0.6.85. It stopped at the
  Hardware page before.

## [0.6.85] - 2026-12-22

### Changed

- **Merged the `server-text` branch into `master` (0.6.84).** The change preview, the errors
  and the event list follow ASD-STE100. See that entry for details.

## [0.6.84] - 2026-12-22

### Changed

- **The change preview follows ASD-STE100.** It uses the setting names and the device
  numbers of the editor, and it identifies a channel by its frequency and label.
- Request errors, config-file errors and new entries in the error list use short sentences.
  Entries that the panel recorded before this version keep their old text.
- The parser's parity test compares the place of an error with the frozen golden files, but
  not its text. The golden files, the parser rules and the written config have not changed.

## [0.6.83] - 2026-12-22

### Changed

- **Merged the `pages-cleanup` branch into `master` (0.6.81 and 0.6.82).** The Hardware,
  Statistics and Errors pages are simpler, and the validation messages follow ASD-STE100.
  See those entries for details.

## [0.6.82] - 2026-12-22

### Changed

- **Validation messages follow ASD-STE100.** Each error and warning, and its *How to
  correct this* text, uses short sentences and the setting names that the editor shows.
  The rules, the issue codes and the paths have not changed.
- The parity test compares the severity, code, path and order of each issue with the frozen
  golden files, but not the message text. The golden files have not changed.

## [0.6.81] - 2026-12-22

### Changed

- **Hardware:** a healthy SDR is one line, and its card opens on a click. An SDR with a
  problem opens by itself, names the problem, and stays open until you close it. A
  problem that is only in the log shows on the line, with a link to *Errors*.
- **Statistics:** the instance list has the correct label (it was *Device*). The channel
  counters are above the closed sections, and the CTCSS counter shows only for a channel
  that uses a tone.
- **Errors:** the introduction is shorter, and the guide is below the list.
- The text of these three pages, with the error guide, follows ASD-STE100. Messages that
  come from the server have not changed.

## [0.6.80] - 2026-12-22

### Changed

- **Merged the `editor-cleanup` branch into `master` (0.6.79).** The instance editor is
  simpler. See that entry for details.

## [0.6.79] - 2026-12-22

### Changed

- **A simpler instance editor.** The common settings are in view, and the others are
  under *Advanced*, which shows how many have a value. Click an error to open it.
- **One state for each row.** *On*, *Off* and *Standby* replace the *Disable* and
  *Enabled* checkboxes. *Off* sets `disable`; *Standby* sets `enabled = false`
  (channels and mixers, with a build that has the control socket). The config keys
  are the same.
- *Duplicate*, *Copy to channel* and *Remove* are in a ⋯ menu on each row, also on
  a wide screen. *Rename* and *Delete* are in a ⋯ menu beside *Restart*.
- *Devices* and *Mixers* are first on the page. *Instance settings* is closed at
  first, and *Service account* opens by itself only if it needs attention.
- Labels are shorter. The defaults are in the empty fields, not in the labels.
- The labels, help text and messages of the editor follow ASD-STE100. Validation
  messages, which come from the server, have not changed.

## [0.6.78] - 2026-12-22

### Changed

- **Merged the `overview-band-view` branch into `master` (0.6.77).** The Overview is a
  live band view, and the side panel is simpler. See that entry for details.

## [0.6.77] - 2026-12-22

### Changed

- **The Overview is a live band view.** *Receives now* has a card for each channel
  with an open squelch. Below it, each SDR's window is a strip with its channels
  in place: green while they receive, and empty where a new channel fits. Uptime
  and the overflow and failure counters are no longer on this page; Statistics,
  Hardware and Errors have the counters. While the Overview is open, the panel
  reads the control sockets, as it does for the Hardware page.
- **A simpler side panel.** Instances with a problem are at the top, with one word
  for the problem. The others show their center frequency; the serial number is in
  the hover text. *Sort by* is gone. The connection indicator shows only when live
  updates stop.
- *Stats* is now *Statistics*, after Hardware in the navigation.
- The text of the Overview, the side panel and the banners follows ASD-STE100.

## [0.6.76] - 2026-11-26

### Changed

- **Merged the `tx-tag-idle-text` branch into `master` (0.6.74, 0.6.75).** Icecast
  outputs get *Title when quiet*, and the bundled rtl_airband moves to fork v7.7.0,
  whose stream titles work on Icecast 2.5. See those entries for details.

## [0.6.75] - 2026-11-26

### Changed

- **Bundled rtl_airband moves from fork v7.6.1 to v7.7.0.** One new config key,
  `tx_tag_idle_text` (0.6.74). No new CMake options or dependencies.
  - **Stream titles work on Icecast 2.5.** libshout 2.4.6 sends its title request
    without credentials and retries with them only when the server closes the
    connection, which Icecast 2.5 doesn't do, so every Send tx tags and Send scan freq
    tags update failed there. rtl_airband now sends the request itself, with the
    login, on outputs without TLS. TLS outputs still use libshout.
  - A cleared title is sent as a space. Icecast 2.5 accepts an empty title but
    keeps the old one.
  - Title updates that fail now log `Failed to set Icecast metadata for …` with the
    server's answer (outputs without TLS).

## [0.6.74] - 2026-11-26

### Added

- **Title when quiet, for an Icecast output with Send tx tags** (`tx_tag_idle_text`,
  fork v7.7.0). The stream's title shows this text, such as *Scanning*, between
  transmissions instead of going blank. The field appears while Send tx tags is on,
  or while it still has a value. Turning Send tx tags off with a value left is an
  error, because rtl_airband won't start with it. On an instance whose rtl_airband
  predates v7.7.0, the field says it needs the fork, and validation warns that the
  title is cleared instead.

### Changed

- The rtl_airband log line `Failed to set Icecast metadata for …` (fork v7.7.0, which
  sends titles on plain connections itself) is classed as an Icecast warning, as the
  libshout wording already was.

## [0.6.73] - 2026-11-25

### Changed

- **Merged the `serial-ellipsis` branch into `master` (0.6.72).** Serials that fit in
  the side panel are no longer shown as "…". See that entry for details.

## [0.6.72] - 2026-11-25

### Fixed

- **Serials shown as "…" in the side panel despite having room**, in Firefox at least.
  It happened on rows whose name is narrow in the browser's font (*rtl_151*): a
  rounding error left the serial a fraction of a pixel short.

## [0.6.71] - 2026-11-25

### Changed

- **Merged the `side-panel-resize` branch into `master` (0.6.70).** The side panel
  sizes itself to its content, up to a quarter of the page, and can be resized by
  dragging its edge. See that entry for details.

## [0.6.70] - 2026-11-25

### Added

- **The side panel can be resized.** Drag its right edge to any width from 192px to
  half the page; it's remembered per browser. Double-click the edge to go back to the
  automatic width. With the edge focused, the arrow keys, Home, End and Enter (back to
  automatic) work too.

### Changed

- **The side panel sizes itself to show each instance's name, serial and center
  frequency in full**, up to a quarter of the page. It used to be 256px wide whatever
  the content. Past a quarter, long names are shortened; the frequency is left out only
  when less than five characters of the name would remain. Phones are unchanged.

## [0.6.69] - 2026-11-24

### Changed

- **The FFT bin collision check uses the nearest bin, as fork v7.6.0 does.** It used to
  round down, and one bin further for a channel exactly on a bin, matching older
  rtl_airband. Only channels less than one bin width apart (5 kHz at the defaults) are
  affected: some pairs that were blocked are now allowed, and some that were allowed
  are now blocked. An instance still running stock rtl_airband or an older fork release
  is checked with the new rule too.

## [0.6.68] - 2026-11-24

### Changed

- **Bundled rtl_airband moves from fork v7.5.0 to v7.6.1.** There are no new config
  keys, CMake options or dependencies.
  - Each channel uses the nearest FFT bin. Signal and noise levels rise by up to 1.9 dB
    on channels that were a full bin off, so a manual `squelch_threshold` may need
    adjusting. The panel's bin collision check follows in 0.6.69.
  - A mixer no longer loses audio from its other inputs while one input is stopped, as
    when a `mixer_remote` sender restarts.
  - A channel `bandwidth` at or above the sample rate (16000 in this build) leaves the
    lowpass filter off and logs a warning. The filter used to become unstable.
  - A restarted `mixer_remote` sender is counted once, as `reason="seq_restart"`.
  - `rtl_airband -v` and the startup log name the librtlsdr in use.

## [0.6.67] - 2026-11-24

### Fixed

- On phones, a "99+" count on the Errors tab no longer covers its icon. The landscape
  strip is 16px wider to fit it.

## [0.6.66] - 2026-11-24

### Changed

- **Merged the `rail-sdr-info` branch into `master` (0.6.64 and 0.6.65).** The
  left-hand instance list shows each SDR's serial and center frequency, and can be
  sorted by name, serial or center frequency. See those entries for details.

## [0.6.65] - 2026-11-24

### Added

- **Sort by for the left-hand instance list: name, serial or center frequency.** The
  choice is remembered per browser, like the Hardware page's. Numbers sort in order
  (9 before 10), an instance with several SDRs sorts by the one shown, ties go by
  name, and instances without a serial or center frequency (scan SDRs) go last.

## [0.6.64] - 2026-11-24

### Added

- **The left-hand instance list shows each SDR's serial number and center
  frequency**, as *name - serial - center frequency* (MHz). A long name is cut short
  so they still show; when that would leave only a few characters of it, the
  frequency is left out. A scan device has no center frequency, and an instance with
  several SDRs shows its first and how many more (*+1*). Hovering over a row gives
  the full name and every SDR.
- `devices` (serial and `centerFreqHz`) on each instance in `GET /api/instances`.

## [0.6.63] - 2026-11-24

### Changed

- **Merged the `errors-acknowledge` and `mobile-layout` branches into `master`
  (0.6.61 and 0.6.62).** The Errors page gains Acknowledge all, shared by every
  browser, and phones and small tablets get their own layout. See those entries
  for details.

## [0.6.62] - 2026-11-24

### Added

- **A layout for phones and small tablets (below 1024px wide), upright or on their
  side.** Overview, Stats, Hardware and Errors are tabs along the bottom, or a slim
  strip on the left in landscape, with the error count on the Errors tab; instances
  are behind ☰. In the editor, devices, channels and outputs are full-width sections
  instead of boxes inside boxes, and their actions are in a ⋯ menu per row. A row
  that's disabled or not enabled says so beside its name. On an upright phone,
  Hardware's channel readings and Stats' device counters are lists, not tables.
  Inputs, checkboxes and buttons are bigger, and inputs are 16px so iOS doesn't zoom
  the page in. Nothing typed is lost when the screen turns.

### Fixed

- **Text printed over other fields:** a file output's checkboxes landed on each other
  on a phone, the save bar's change preview ran under its buttons, and a tapped-open
  tooltip stayed over its neighbours (it now closes on a scroll or a tap elsewhere).
- **Only the first few characters showing:** titles squeezed by the buttons beside
  them (channels, mixers, output stats, instance names), and fields a few characters
  wide inside nested boxes.
- **Content off the right edge:** Remove channel, Remove output and the Stats channel
  selector.
- The bottom of the page no longer hides behind a phone browser's own bars.
- The Stats chart's tooltip rounds its values to two decimals.

## [0.6.61] - 2026-11-24

### Added

- **Acknowledge all, on the Errors page.** The button clears the list and the
  count next to Errors, for every instance and in every browser: open ones
  follow at once, and it survives reloads and panel restarts. Only what is
  logged afterwards shows up again. Nothing is deleted: **Show acknowledged**
  brings earlier entries back, dimmed, until stats retention removes them. With
  an instance or Show filter on, it asks first, since it also covers what the
  filter hides.
- `POST /api/events/acknowledge`, `acknowledgedId` in `GET /api/events`, and an
  `events-acknowledged` websocket message.

### Changed

- **The count next to Errors is now the unacknowledged errors and warnings**, the
  same in every browser. Opening the page no longer clears it. After upgrading it
  counts everything still in the log until the first Acknowledge all. Opening the
  page still moves the blue "new" bar, per browser.

## [0.6.60] - 2026-11-23

### Changed

- **Merged the `fm-demod` branch into `master` (0.6.58 and 0.6.59).** The bundled
  rtl_airband moves to fork v7.5.0, and Instance settings gains an FM demodulator
  selector (`fm_demod`). See those entries for details.

## [0.6.59] - 2026-11-23

### Added

- **FM demodulator setting (`fm_demod`).** Instance settings has a selector
  for the demodulator used by every NFM channel of an instance: `fast_atan2`
  (what rtl_airband uses when the key is absent), `atan2` (exact) or `quadri`
  (quieter and distorted on weak signals; prefer `atan2`). The default is an
  approximation that adds a third harmonic to CTCSS tones, which can set off
  false paging-tone detections in decoders fed by `udp_stream`; `atan2` avoids
  that, but quiet audio comes out up to about 4 dB lower (loud peaks stay
  about the same). Any other value is an error. Changing it always restarts
  the instance, since live reload doesn't cover it. The key used to be kept as
  an unknown setting.
- It needs fork v7.5.0 or newer (the bundled build) with NFM. Builds whose
  `rtl_airband -v` Features line doesn't list `fm_demod` ignore the key: the
  panel locks the selector and warns if the key is already set. Upgrade an
  instance's rtl_airband before setting it.

## [0.6.58] - 2026-11-23

### Changed

- **Bundled rtl_airband moves from fork v7.4.1 to v7.5.0.** It adds one global
  config key, `fm_demod`, which selects the FM demodulator for NFM channels, and
  a matching `fm_demod` name on the `rtl_airband -v` Features line of NFM builds.
  Without the key nothing changes. There are no new CMake options or
  dependencies. The panel keeps the key as an unknown setting until 0.6.59
  models it.

## [0.6.57] - 2026-11-22

### Changed

- **Merged the `install-build-options` branch into `master` (0.6.56).** install.sh
  can build rtl_airband from the fork source in the release with the features you
  choose (SoapySDR, PulseAudio, NFM, rdio-scanner). See that entry for details.

## [0.6.56] - 2026-11-22

### Added

- **install.sh can build rtl_airband on your machine with the features you
  choose.** `--build-rtl-airband` (or answering "build it here" when the
  installer asks) builds the pinned fork from source instead of installing the
  prebuilt static binary. `--with-`/`--without-` `nfm`, `rdio-scanner`,
  `soapysdr` and `pulseaudio` pick the features, and `--platform` sets the CPU
  optimization (`native` by default). This is how to get SoapySDR (Airspy,
  SDRplay, HackRF and other radios) or PulseAudio output, which the prebuilt
  binary can't include. The installer lists the compiler and libraries it
  needs and offers to install them with apt or dnf. It checks that the built
  binary reports each feature you asked for. A failed build installs nothing
  and leaves the current rtl_airband in place.
- An upgrade rebuilds with the same features, and skips the build when the
  version and features haven't changed. The choice is kept in
  `/usr/local/lib/rtl-airband-panel/rtl_airband.build`.
  `--prebuilt-rtl-airband` switches back to the prebuilt binary.
- Release tarballs now include the fork's full source,
  `source/RTLSDR-Airband-<version>.tar.gz`, which the source build uses.
  `SOURCE.txt` points to it.

## [0.6.55] - 2026-11-05

### Changed

- **Merged the `errors-show-filter` branch into `master` (0.6.53 and 0.6.54).** The
  Errors page remembers its Show filter and gains "Warnings only", and the bundled
  rtl_airband moves to fork v7.4.1. See those entries for details.

## [0.6.54] - 2026-11-05

### Changed

- **Bundled rtl_airband moves from fork v7.4.0 to v7.4.1.** Icecast title updates
  (`send_tx_tags`, `send_scan_freq_tags`) and the stats file are now handled on
  their own threads, so a slow Icecast server or a filesystem frozen by a VM
  backup no longer drops audio. auto_ppm gains hysteresis on its deadband, so a
  dongle sitting between two whole-ppm values stops flipping between them. There
  are no new config keys, CMake options, dependencies or feature flags. The
  Hardware page already shows the new "within deadband (hysteresis)" reason. The
  status reply's new `settled` field isn't used yet.
- The `auto_ppm_deadband_hz` help text explains the hysteresis.
- The "Outputs falling behind" guide entry names the causes v7.4.1 fixes, and now
  recommends v7.4.1 or newer.

### Added

- Stats labels and tooltips for `icecast_tx_tag_update_count` and fork v7.4.1's
  `icecast_metadata_failure_count` and `icecast_metadata_superseded_count`.
  Neither new counter adds to the output failure total or creates Errors page
  counter events, because audio is unaffected.

### Fixed

- The Errors page recognises fork v7.4.1's `Icecast metadata for …` warning: the
  guide links it to Icecast problems, and it's kept when running without `-j`. The
  Icecast guide entry says a metadata message means only a title update failed.
- The auto_ppm residual tooltip still gave the deadband from before fork v7.4.0
  (0.75 ppm, wider below about 133 MHz). It now says 1 ppm, wider below 100 MHz.

## [0.6.53] - 2026-11-05

### Added

- **Errors page: "Warnings only" in the Show filter**, so you can look at
  warnings without the errors. Restart markers still follow their own checkbox
  under every option.

### Changed

- **Errors page: the Show filter is remembered** in this browser, across page
  changes and reloads, until you change it. The Instance filter and the Restart
  markers checkbox still reset when you open the page.

## [0.6.52] - 2026-11-04

### Changed

- **Merged the `stats-disk-io` branch into `master` (0.6.47 to 0.6.51).** The
  stats database writes about 1,000× less to disk, status polling no longer goes
  through `sudo`, and the bundled rtl_airband moves to fork v7.4.0. The first
  start replaces `stats.db`, so chart history starts over. See those entries for
  details.

## [0.6.51] - 2026-11-04

### Changed

- **The stats database writes about 1,000× less.** On a 12-instance install, the
  panel was nearly all of the VM's steady disk writes, and that churn likely
  made nightly backups longer, which is when every instance lost audio. Samples
  are now held in memory and written once per 5-minute bucket as packed,
  append-only rows, and pruning deletes whole buckets from the oldest end. The
  charts and API return the same points as before. Measured with `stats_load`
  (2,338 series over 12 instances, every 15 s, on an assumed mix of how often
  values change):

  | | Before | After |
  |---|---|---|
  | Written per simulated day, from empty | 134.6 GB | 128 MB |
  | Written per hour at 7 days of history, polling | 5,851 MB | 2.9 MB |
  | Written per hour at 7 days of history, prune | 2,404 MB | 6.6 MB |
  | Read by a prune on a cold cache | 1,785 MB | 2 MB |
  | Database at 7 days | 5.6 GB | 352 MB |
  | 24 h chart query, first metric after a cold cache, then the next two | 3,458 ms, then 54–58 ms | 746 ms, then 12–14 ms |
  | Latest values on a cold start | 247 ms | 5.7 ms |

  The "before" database was bulk-loaded, so it's less fragmented than a real one.
- **A crash can now lose up to 5 minutes of chart history.** A clean stop or
  restart loses nothing.
- Chart timestamps are stamped to the whole second, and a sample can outlive the
  retention window by up to 5 minutes.
- `synchronous=NORMAL` on the stats database, so commits no longer fsync. It no
  longer vacuums: freed pages are reused, so the file doesn't shrink if you lower
  the retention until you run `VACUUM` with the panel stopped.

### Upgrade notes

- **The first start replaces `stats.db`, and chart history starts over.** The
  error log, hardware readings and Overview counter zero points are kept. It
  builds a new file and renames it into place, because converting or vacuuming
  the old file would itself be gigabytes of I/O on a busy disk. Rolling back
  also works, with empty charts, and rolling forward again keeps the new data.

### Fixed

- The docs-screenshot scripts work with the new layout. `prepare-db.py` needs a
  source `stats.db` from this version or newer.

## [0.6.50] - 2026-11-04

### Added

- **`stats_chunk`, a packed format for stats samples.** It stores one series'
  samples for a 5-minute bucket, at about 2 bytes a sample for a value that
  doesn't change. Values come back with exactly the bits they went in with, and
  two chunks concatenate into one, so a mid-bucket flush can append without
  decoding. Nothing uses it yet; the next version does.

## [0.6.49] - 2026-11-04

### Changed

- **Bundled rtl_airband moves from fork v7.3.0 to v7.4.0.** It fixes more
  auto_ppm hunting seen on prod: divergence only counts steps in the same
  direction, a lone channel asking for more than 5 ppm is held once the device
  has converged, and the deadband floor rises from 0.75 to 1 ppm, because the
  driver takes whole ppm. There are no new config keys, CMake options or
  dependencies. The Hardware page already shows the new hold through auto_ppm's
  reason text. The status reply's new `converged` field isn't used yet.
- The `auto_ppm_deadband_hz` help text gives the new floor, and says the Hz
  value now only matters below 100 MHz.

## [0.6.48] - 2026-11-04

### Changed

- **Status polling no longer goes through `sudo`.** In sudo mode the panel ran
  `sudo systemctl show` about twice every 5 s, and each call logs four journal
  lines, about 5,000 lines an hour. `systemctl show` is read-only and works
  without root, so it now runs directly. Start, stop, restart, enable, disable,
  `daemon-reload`, unit-file writes and `journalctl` still use `sudo`.
- The `systemctl show` line is gone from `deploy/rtl-airband-panel.sudoers`. An
  installed rule that still has it is harmless, and re-running `install.sh`
  replaces it.

## [0.6.47] - 2026-11-04

### Added

- **`stats_load`, a load generator for the stats database**
  (`crates/panel/examples/stats_load.rs`). It replays 2,338 series over 12
  instances every simulated 15 s through the real `StatsDb` and reports bytes
  written and read from `/proc/self/io`, plus the database and WAL sizes. It
  measures the storage rework that follows.

### Changed

- `StatsDb::prune_before` takes an explicit cutoff, so the generator can
  simulate time, and `StatsDb::flush` exists ahead of write buffering (it does
  nothing yet). Behavior is unchanged.

## [0.6.46] - 2026-11-04

### Changed

- **Merged the `fork-v7.3` branch into `master` (0.6.44, 0.6.45).** The bundled
  rtl_airband moves to fork v7.3.0, and the panel can set its new auto_ppm
  voting settings. See those entries for details.

## [0.6.45] - 2026-11-04

### Added

- **auto_ppm voting settings (fork v7.3.0).** The device editor gets Auto PPM
  min voters (`auto_ppm_min_voters`) and Auto PPM deadband
  (`auto_ppm_deadband_hz`), and both now round-trip as modeled settings.
  - Validation matches rtl_airband's startup checks: min voters 1-32, deadband
    0-1000 Hz, min voters must be 1 in scan mode, and it can't exceed the
    device's channels plus reserved channels. Disabled devices are skipped,
    because rtl_airband doesn't read them.
  - Changing either key is predicted as needing a restart.
  - On a build without the `auto_ppm_voting` feature, both fields are marked
    "needs the fork" and the settings warn. A value that's already set can
    still be cleared.
  - Min voters is hidden on scan devices unless it holds a value.
- **The Hardware page's Auto PPM row shows the effective deadband**, and the
  required voters when above 1. On low-band devices a residual of a few ppm is
  normal, and this shows why it's left alone.

### Fixed

- **"auto_ppm active, measuring…" no longer hides a hold.** The Frequency error
  card said this whenever there was no residual, including while channels
  disagreed. It now gives rtl_airband's reason, such as `1 voter, need 2`.
- **The auto_ppm error guide suggested a setting that doesn't exist.** It said
  to exclude a channel from auto_ppm in the channel editor. It now suggests min
  voters and the deadband, and lists mobiles and low-band channels as causes.
- Tooltips no longer say auto_ppm's deadband is always 0.75 ppm, and they
  explain that each step now takes two readings.

## [0.6.44] - 2026-11-04

### Changed

- **Bundled rtl_airband: fork v7.2.1 → v7.3.0.** This release hardens how
  auto_ppm decides to move the correction, after it hunted and tripped its
  divergence guard in production on v7.2.1.
  - Every step now needs two consecutive same-sign readings, the second from
    newer transmissions, so each step takes at least two intervals. This
    applies to every auto_ppm device, with no config change.
  - The deadband now also has a Hz term (`auto_ppm_deadband_hz`, default
    100), which widens it below about 133 MHz.
  - New device keys `auto_ppm_min_voters` and `auto_ppm_deadband_hz`, and the
    `auto_ppm_voting` Features name. The panel keeps them as unknown settings
    until the next version models them.
  - No new CMake options or dependencies, so the release build is unchanged.

## [0.6.43] - 2026-11-03

### Changed

- **Merged the `fork-v7.2.1` branch into `master` (0.6.42).** The bundled
  rtl_airband moves to fork v7.2.1 (upstream v7.0.1 merged in). Nothing
  changes at runtime; see 0.6.42.

## [0.6.42] - 2026-11-03

### Changed

- **Bundled rtl_airband: fork v7.2.0 → v7.2.1.** This release merges
  upstream v7.0.1, which adds Ubuntu 26.04 to upstream's CI and
  devcontainer.
  - rtl_airband behaves the same: no new config keys and no new
    Features.
  - The fork's CMake now fails at configure time when `RTLSDR`,
    `SOAPYSDR`, `PULSEAUDIO` or `PROFILING` is on but its library is
    missing. Before, it quietly built without that library.
  - The release build already sets every driver flag explicitly
    (`PULSEAUDIO`/`SOAPYSDR` off), so the bundled binary is unchanged.
  - Anyone building rtl_airband themselves now gets an error instead of
    a binary that's silently missing a driver. `RDIO_SCANNER` is still
    auto-detected.

## [0.6.41] - 2026-11-03

### Changed

- **Merged the `fork-v7.2` branch into `master` (0.6.40).** The bundled
  rtl_airband moves to fork v7.2.0, which sizes RTL-SDR USB transfers to
  the sample rate. The editor gains a USB transfer size field
  (`buffer_size`), with validation and a feature lock for older builds.
  See 0.6.40 for details.

## [0.6.40] - 2026-11-03

### Changed

- **Bundled rtl_airband: fork v7.1.0 → v7.2.0.** The new fork release
  sizes each RTL-SDR USB transfer to half an audio batch (62.5 ms) for the
  sample rate. Before, every transfer was a fixed 320000 bytes, which at
  1.024 Msps is 156 ms. The demod then sometimes emitted two batches back
  to back, which was the main cause of `output_overrun_count` on
  low-sample-rate instances. When `buffers` is left blank, the fork picks a
  count that keeps total USB buffering at the old 3.2 MB. There are no new
  build options or dependencies.
- The editor's **Buffers** label now reads "auto" instead of "default 10"
  on builds with the new sizing (Features line `usb_chunk_sizing`). Its
  tooltip and the `device-buffers-invalid` hint no longer promise a
  default of 10.
- The Errors guide's **Outputs falling behind** entry names old
  rtl_airband builds on RTL-SDR below 2.56 Msps as a cause, and suggests
  the bundled v7.2.0 as the fix.

### Added

- **`buffer_size` on rtlsdr devices** (fork v7.2.0+), shown as **USB
  transfer size** in the device editor.
  - Before, it was kept only as an unknown setting.
  - It is validated like the fork does: a whole number, a positive
    multiple of 512, at most 16777216 (`device-buffer-size-invalid`).
  - On builds without `usb_chunk_sizing`, the field is locked as "needs
    the fork", and a set value warns that it's ignored.
  - The change preview treats it as restart-only: the fork reads it when
    the RX thread starts, and `reload_diff` ignores it.
  - `buffer_size = 320000` with `buffers = 10` restores the old sizing.

## [0.6.39] - 2026-11-03

### Changed

- **Merged the `installer-airband-version` branch into `master`
  (0.6.38).** Before asking whether to install the bundled rtl_airband,
  install.sh now lists every rtl_airband already on the machine. Each
  shows its version, whether it's the jschmall fork, and how it compares
  with the bundled version. A line says what each answer does. See
  0.6.38 for details.

## [0.6.38] - 2026-11-03

### Changed

- **install.sh shows the rtl_airband already on the machine before asking
  whether to install the bundled one.**
  - Each copy is listed with its version and whether it's the
    jschmall/RTLSDR-Airband fork, decided the same way the panel does.
  - A fork build is compared with the bundled version: the same, older or
    newer.
  - The copy an earlier install bundled into
    `/usr/local/lib/rtl-airband-panel` is now listed too. Before, it wasn't
    mentioned at all.
  - A line under the list says what each answer does. If you already have
    this fork version, it says installing again changes nothing. If it's
    older, it says yes upgrades it. If the machine's own rtl_airband is
    already the current fork, it says you don't need the bundled one. If
    there's none at all, it says the panel has nothing to run until you
    install one.
- After the choice, install.sh says which rtl_airband it's keeping, or
  that the bundled one is unchanged or being upgraded, and from which
  version. The closing summary describes the rtl_airband new instances
  will run the same way.
- The panel-only warning about non-fork builds is skipped when that
  rtl_airband is already the current fork.

## [0.6.37] - 2026-11-03

### Changed

- **Merged the `hardware-sort` branch into `master` (0.6.35).** The
  Hardware page can be sorted by **Instance**, **SDR serial** or
  **Severity** (worst first), and each SDR card has an issue badge
  listing what's wrong. The default order is now every SDR by serial.
  See 0.6.35 for details.

## [0.6.36] - 2026-11-03

### Changed

- **Merged the `errors-guide` branch into `master` (0.6.34).** The Errors
  page gets a **How to fix** button on each event it recognizes, and a
  collapsible **Common errors and how to fix them** key covering 20 kinds
  of problem. See 0.6.34 for details.

## [0.6.35] - 2026-11-03

### Added

- **Sort the Hardware page** by **Instance**, **SDR serial** or
  **Severity**. The page remembers the choice.
  - *Instance* groups SDRs under their instance, by instance name.
  - *SDR serial* and *Severity* show one list of every SDR across all
    instances. A card whose instance isn't live says why.
  - *Severity* puts the worst SDR first, in three tiers:
    - **not receiving properly:** instance down, input failed, clipping,
      or dropping samples;
    - **something to change:** lower the gain, fix the PPM correction,
      auto_ppm tripped, or errors logged for the instance in the last 15
      minutes;
    - **optional:** room to raise the gain, an unsaved auto_ppm
      correction, or no live readings.

    It counts findings rather than adding up a score, so the order only
    changes when an SDR gains or loses a finding. Clipping and dropped
    samples count for a minute after the last one. Ties go by how far
    the correction is off, then by serial.
- **Each SDR card has an issue badge:** *OK*, or the number of findings
  in the worst one's colour. Its tooltip lists them. The findings come
  from the same advice the card shows.

### Changed

- The default order lists every SDR by serial. Before, instances were
  grouped and ordered by their first SDR's serial.
- Tooltips keep line breaks.
## [0.6.34] - 2026-11-03

### Added

- **The Errors page explains how to fix what it shows.**
  - Events it recognizes get a **How to fix** button:
    - hover or focus shows a one-line summary;
    - click shows the likely causes and fixes under the event, with a
      link into the guide.
  - **Common errors and how to fix them** is a collapsible key at the top
    of the page. It has 20 kinds of problem in six groups: service, SDR
    hardware, frequency correction, streaming and outputs, recording files,
    and sockets and ports.
    - Kinds that appear in the loaded log show a count and are listed
      first in their group.
    - The key remembers whether it was left open.
  - Matching uses each event's systemd state change, its counter (every
    counter the panel records is covered), or its log line, with patterns
    taken from the messages the bundled fork, librtlsdr and systemd actually
    write. Lines it doesn't recognize get no guide rather than a generic
    one.
  - The *keyword match* and *repeats* notes, and the event's source, now
    have tooltips that work with the keyboard and on touch screens. Before,
    these were hover-only `title`s.

## [0.6.33] - 2026-11-02

### Changed

- **Merged the `fork-v7.1` branch into `master` (0.6.25–0.6.32).**
  - **The bundled `rtl_airband` is now fork v7.1.0** (was v6.5.0). That's
    the fork on top of upstream v7.0.0. The bundled build no longer
    supports Mirics dongles, because upstream removed the driver.
  - **Automatic PPM correction (`auto_ppm`):**
    - edited in the device editor (RTL-SDR only);
    - validated the way the fork checks it at startup;
    - the change preview says whether it applies live or needs a
      restart;
    - shown on the Hardware page, with **Save to config** to keep a
      learned correction.
  - **`split_tx_drop_shorter_than`** (upstream #580) on file and rawfile
    outputs, with validation.
  - **Drivers are checked against the instance's build:** a Mirics
    device on fork v7.1.0+, or a SoapySDR device on the bundled build, is
    flagged before rtl_airband refuses to start.
  - Tested on a real RTL-SDR with the bundled build. The change preview
    matched what rtl_airband reported for every auto_ppm change.

## [0.6.32] - 2026-11-02

### Fixed

- After Save to config, the editor's "Not saved yet" notice now goes away
  once the change is saved or applied live. Before, it stayed next to the
  "Applied live" message. Found while testing auto_ppm on a real RTL-SDR
  (NESDR SMArt v5) with the bundled fork v7.1.0 build:
  - auto_ppm converged from −10 ppm to 0 against NOAA 162.550 MHz.
  - Turning it on and off, Save to config, and a parameter change all
    behaved as the change preview predicted. The fork's `reload_diff`
    reported the same thing each time.

## [0.6.31] - 2026-11-02

### Changed

- **Docs for fork v7.1.0.**
  - README: the bundled build supports RTL-SDR only (no Mirics) and has
    automatic PPM correction.
  - User guide: a new "Automatic PPM correction" section (turning it on,
    Off-but-ready, Save to config, what happens when it trips, squelch
    for continuous transmitters), and the live-apply lists updated.
  - DEVELOPMENT.md: the auto_ppm live-apply rules, the Hardware API's
    auto_ppm fields, the driver gate, the `auto_ppm` feature name, the
    upstream v6.3.x tag clash, and the bundled build without libmirisdr.

## [0.6.30] - 2026-11-02

### Added

- **Automatic PPM correction in the device editor** (rtlsdr only, fork
  v6.6.0+). It has three states: *Not set*, *On*, and *Off, ready to
  turn on live*, which keeps `auto_ppm = false` so it can later be
  turned on without a restart. The interval, max ppm and max step fields
  show while it's set, with their defaults as labels. On a build without
  auto_ppm the field is marked "needs the fork". Switching the device
  to another type clears all four settings.
- **Auto PPM on the Hardware page.** A device running auto_ppm shows its
  live correction next to the saved one, how many channels are voting,
  how many adjustments it has made and when it last made one, and its
  limits. A tripped auto_ppm shows why it stopped. While it's active,
  the Frequency error tile reports auto_ppm's residual instead of
  suggesting a correction.
- **Save to config.** When auto_ppm has moved the correction away from
  the saved value, a "Save N ppm to config…" button opens the editor
  with that device's correction set to N in the unsaved draft. The
  change preview shows it as a live correction change; review it, then
  Save or Apply live. (auto_ppm starts again from the saved correction
  after every restart.)
- **"Drop recordings shorter than"** (`split_tx_drop_shorter_than`) on
  file and rawfile outputs, next to Min RX seconds.

### Changed

- The screenshot tooling's fake control sockets report auto_ppm status
  for devices that set it, and `FAKE_AUTO_PPM_TRIPPED` shows chosen
  instances' auto_ppm as tripped. The fake `-v` binary reports fork
  v7.1.0.

## [0.6.29] - 2026-11-02

### Added

- **The panel reads auto_ppm's live state.** On fork v6.6.0+, each device's
  control-socket `status` reply carries an `auto_ppm` object: whether it's
  on or has tripped (and why), the last measured residual, how many
  channels voted, the adjustment count, and its limits. The Hardware
  API passes it through as `SdrHealth.autoPpm`, alongside the config's
  `correction` (`configCorrection`) and `auto_ppm` key
  (`autoPpmConfigured`), so the UI can show when the live correction
  has moved away from the saved one.
- Tooltips for the new stats metrics `device_ppm_correction`,
  `device_auto_ppm_residual_ppm`, `device_auto_ppm_adjustment_count` and
  `channel_split_tx_dropped_counter`.

### Changed

- **No suggested correction while auto_ppm is adjusting.** The
  suggestion uses a carrier-offset average that still holds samples from
  before auto_ppm's last step, so it would contradict auto_ppm. It comes
  back if auto_ppm trips.
- Without `-j` JSON logging, auto_ppm's trip ("auto_ppm disabled: …") is
  logged as an error on the Errors page, and its max_ppm clamp warning
  as a warning. Before, the clamp warning matched no keyword and was
  dropped.

## [0.6.28] - 2026-11-02

### Added

- **The change preview predicts auto_ppm edits** the way fork v7.1.0's
  `reload_diff` handles them:
  - Adding `auto_ppm` to a device that started without it needs a
    restart, even as `auto_ppm = false`. After that restart, turning it
    on or off (or removing the key, which means off) applies live.
  - Turning it off live puts the configured correction back, and the
    preview says so.
  - Changing `auto_ppm_interval`, `auto_ppm_max_ppm` or
    `auto_ppm_max_step` needs a restart.
  - While auto_ppm is on, an unchanged `correction` is left to auto_ppm.
    A changed one is applied live and becomes auto_ppm's new starting
    point.
- Tests for `split_tx_drop_shorter_than`: a global change needs a
  restart, while a change on a channel's output re-creates that channel
  live.

## [0.6.27] - 2026-11-02

### Added

- **Validation for the fork v7.1.0 settings**, matching the fork's own
  startup checks:
  - `split_tx_drop_shorter_than` must be at least 0 and below
    `split_max_file_time`, globally and on each file/rawfile output
    (using the output's own values, else the global ones). It's an error
    on a mixer output and ignored without `split_on_transmission`
    (warning), like the other `split_*` settings.
  - `auto_ppm` only works on rtlsdr devices, even when set to false.
    `auto_ppm_interval` must be 5–86400, `auto_ppm_max_ppm` and
    `auto_ppm_max_step` 1–100, all whole numbers. With `auto_ppm` set,
    `correction` must start within ±`auto_ppm_max_ppm`. The three
    parameters do nothing without `auto_ppm` (warning).
- **Device drivers are checked against the instance's rtl_airband.** A
  fork build lists its optional drivers on its `-v` Features line. If a
  device needs one the build doesn't have, that's now an error, because
  rtl_airband won't start: a `mirisdr` device on fork v7.1.0+ (upstream
  v7.0.0 removed the driver), or a `soapysdr` device on the bundled
  build (SoapySDR off). Stock builds, unidentified builds and fork
  releases older than the Features line are not checked.
- On a fork build older than v6.6.0, `auto_ppm` gets the usual "needs
  the fork" warning (it's ignored there).
- Hints for the six new issue codes. The device-type hints now say that
  mirisdr only works with builds older than upstream v7.0.0.

## [0.6.26] - 2026-11-02

### Added

- **The config model knows fork v7.1.0's new settings**, so they're
  read, edited and written as real fields instead of being carried along
  as unknown settings:
  - `auto_ppm`, `auto_ppm_interval`, `auto_ppm_max_ppm` and
    `auto_ppm_max_step` on devices (fork v6.6.0). The three parameters
    are written as ints, which the fork requires.
  - `split_tx_drop_shorter_than`, globally and on file and rawfile
    outputs (upstream #580), written as a float like the other
    `split_*` settings.
  - Round-trip tests over a new fixture,
    `crates/airband-config/tests/data/fork-v7.conf` (kept out of
    `fixtures/`, whose files all have frozen parity goldens).

## [0.6.25] - 2026-11-02

### Changed

- **Bundled rtl_airband updated from fork v6.5.0 to v7.1.0.** v7.1.0 is
  the fork's delta on top of upstream v7.0.0. It brings:
  - automatic PPM correction (`auto_ppm`, fork v6.6.0);
  - `split_tx_drop_shorter_than`, which drops split recordings shorter
    than a given length (upstream #580, fork v6.7.0);
  - **no MiriSDR support**: upstream v7.0.0 (#582) removed the mirisdr
    driver, so the bundled build can no longer use Mirics dongles. Build
    an older rtl_airband yourself and point `RTL_PANEL_RTL_AIRBAND_BIN`
    at it if you still need one.
  Until the panel models them, the new settings are kept verbatim as
  unknown settings.
- The release build no longer compiles libmirisdr-4, and the
  static-drivers patch drops its mirisdr entry.
- install.sh's udev rules no longer cover Mirics MSi2500 / SDRplay RSP1
  dongles.

## [0.6.24] - 2026-11-02

### Changed

- **Merged the `issue-hints` branch into `master` (0.6.23).**
  - **How-to-fix hints on validation errors and warnings**: a **?** after
    each issue in the editor shows a one-line fix on hover and a full
    explanation on click.
  - Tooltips stay inside the window, and long issue breadcrumbs wrap
    left-aligned.

## [0.6.23] - 2026-11-01

### Added

- **How-to-fix hints on validation errors and warnings.** Every issue in
  the editor's error and warning list now has a small **?** after it.
  Hover or focus it for a one-line fix; click it to expand an
  explanation of what the problem means and how to fix it, naming the
  fields to change. All 68 issue types have a hint.
  - The hints live in `crates/airband-validate/src/hints.rs`, next to the
    checks, and are generated into `frontend/src/generated/issue-hints.ts`
    by `cargo test`. A test fails if a check emits a code with no hint,
    or a hint is left for a code nothing emits.

### Changed

- Tooltips keep inside the window: near the right edge, or on a narrow
  screen, they shift left instead of running off the page.
- Long issue breadcrumbs in the error and warning list wrap left-aligned
  instead of centered.

## [0.6.22] - 2026-11-01

### Changed

- **Merged the `error-log` branch into `master` (0.6.19–0.6.21).**
  - **The Overview's Overflows and Failures counters start again from
    zero** when the panel restarts an instance or live-applies a change
    to it (#15).
  - **New Errors page**: log errors, failure-counter increases and
    systemd problems from every instance, timestamped, with restarts and
    live applies marked between them (#16).
  - **Fixed**: the stats poller no longer forgets its cached poll when a
    stats file hasn't changed.

## [0.6.21] - 2026-11-01

### Added

- **Errors page (#16).** A new **Errors** section in the left-hand menu
  lists every instance's log errors and warnings, failure-counter
  increases and systemd problems, newest first and grouped by day.
  - Restarts and live applies (the panel's, and ones it didn't make) are
    drawn as dividers between them, so you can see what happened before
    and after a change.
  - Filter by instance, show errors only, or hide the markers. Older
    entries load on demand.
  - Lines whose level came from keyword matching (logs without `-j`) are
    tagged, and folded repeats show a count.
  - Entries arrive live over the websocket.
  - The menu link shows how many errors and warnings arrived since you
    last opened the page: red if any is an error, amber otherwise. This
    is remembered per browser.

### Fixed

- **The stats poller kept its cache when a stats file hadn't changed.**
  It treated an unchanged file like an instance with no stats at all and
  dropped its cached poll. The next real change then had nothing to
  compare with, so counter increases weren't logged, and the Overview read
  its totals back from SQLite.
- Counter events name a series outermost first ("device 0 channel 1
  output 0").

## [0.6.20] - 2026-11-01

### Added

- **Backend for the error log (#16).** The panel now keeps a lasting,
  timestamped record of what went wrong with each instance, plus markers
  where it was restarted. It lives in stats.db (`events` table), is pruned
  with the stats retention, and is served by `GET /api/events`
  (`?instance=`, `?before=<id>` to page back, `?limit=`; newest first). Each
  new entry is pushed over `/api/ws` as `{"type":"event"}`. Sources:
  - **Restart markers**: every restart and live apply done by the panel,
    with the reason, or with the applied and still-needs-restart lists.
  - **systemd**: a unit failing, stopping outside the panel, or
    restarting without the panel asking (systemd's `Restart=` after a
    crash, or `systemctl`).
  - **Failure counters**: icecast disconnects, write/encode/upload
    failures, dropped UDP packets, buffer overflows and output overruns,
    whenever they go up. At most one entry per counter a minute; the
    increases in between are added up.
  - **Journal**: one `journalctl -f` per instance, using the call the
    sudoers file already allows. Lines logged with `-j` keep rtl_airband's
    own level. Plain-text lines are sorted by keywords and marked as such.
    The same line repeated within a minute is counted, not stored again.

## [0.6.19] - 2026-11-01

### Changed

- **The Overview's Overflows and Failures counters start again from zero
  when the panel restarts an instance or live-applies a change to it.**
  - Before, they showed rtl_airband's own running totals. A live apply
    doesn't restart the process, so those totals never went down after a
    fix, and a full restart showed the old totals until the next stats poll.
  - At each restart or live apply, the panel saves the current counter
    values as a zero point and shows only what came after it. Under the
    counters, the card shows "since <time>".
  - The zero point is kept in the stats database, so it survives a panel
    restart.
  - It is dropped automatically when the counters themselves reset (CPU
    time or a counter goes backwards: a new process).
  - A live apply that never reached the process (no control socket,
    unreachable, cooldown) changes nothing.
  - The stats-summary API and websocket message carry the new
    `baselineSetAt` field.

## [0.6.18] - 2026-11-01

### Fixed

- **A brief outage at downloads.xiph.org no longer fails the release
  build.** The static build fetches the speex source (a libshout
  dependency) from xiph.org, and a single reset connection there failed
  the whole release run. The download now retries up to three rounds and
  falls back to the OSUOSL mirror of the same release tree. The pinned
  SHA-256 still has to match, so the build fails if every attempt fails.

## [0.6.17] - 2026-11-01

### Changed

- **Merged the `license-gpl3` branch into `master` (0.6.16).**
  - **The panel is now licensed GPL-3.0-only**, and release archives ship
    the license text and third-party license notices.

## [0.6.16] - 2026-11-01

### Changed

- **The panel is now licensed under GPL-3.0-only (was GPL-2.0-only).**
  The panel depends on axum, and axum pulls in `sync_wrapper`, which is
  Apache-2.0 only. Apache-2.0 code can't be combined with GPL-2.0-only
  code but can be with GPL-3.0. `LICENSE` is now the official GPL-3.0 text
  from gnu.org, and the license fields in the workspace `Cargo.toml` (which
  every crate inherits) and both `package.json` files say `GPL-3.0-only`.
  The bundled `rtl_airband` (`vendor/RTLSDR-Airband`) is a separate
  program that the panel only runs and controls from outside. It keeps its
  own GPL-2.0 license and is unchanged.
- **Release tarballs include license and source information.** Each
  tarball now also contains:
  - `LICENSE.rtl_airband`: the bundled fork's license.
  - `SOURCE.txt`: the fork repository, tag and commit the bundled
    `rtl_airband` was built from, and the panel's own source tag.
  - `source/airband-static-drivers.patch`: the one source change the
    static build applies to the fork.
  - `THIRD-PARTY-LICENSES`: the licenses of every Rust crate linked into
    the panel. It's generated by cargo-about in a new `licenses` stage of
    `packaging/Dockerfile`, configured by `packaging/about.toml`. A
    dependency under a license that isn't on that file's accepted list
    stops the release build.

## [0.6.15] - 2026-10-31

### Changed

- **Merged the `overview-perf` branch into `master` (0.6.14).**
  - **The Overview page loads in well under a second** instead of 5+
    seconds, and its Overflows/Failures counters are pushed live within
    about 5 s of each stats poll.

## [0.6.14] - 2026-10-31

### Fixed

- **The Overview page loads in well under a second instead of 5+ seconds.**
  Its Overflows/Failures counters came from a stats query that scanned
  every stored sample of every instance (millions of rows at the default
  7-day retention) on each load. The query now does one index lookup per
  series: 22 s down to 5 ms for three instances on a seeded 7-day
  database.
- **The Overflows/Failures counters keep up.** They used to refresh only
  once a minute while the live connection was up, and a slow or failed
  request quietly left old numbers in place. They're now pushed over the
  live connection (`/api/ws`, a new `stats-summary` event) within about 5 s
  of each stats poll, and arrive together with the first page load.
  Counters show "–" until the first numbers arrive, instead of a
  misleading 0.

### Changed

- The panel keeps each instance's most recent stats poll in memory, so the
  Overview counters, the instance Stats page's latest values and
  `/metrics` don't query SQLite at all. Stats queries that do hit SQLite
  (history charts, the first read after a restart) run off the web
  server's request threads, so a long stats prune can no longer stall
  other requests.

## [0.6.13] - 2026-10-25

### Changed

- **Merged the `readme-rework` branch into `master` (0.6.12).**
  - **A shorter, screenshot-led README,** a new user guide in
    `docs/guide.md`, and new screenshots of every page, regenerated by
    `scripts/screenshots/run.sh`.

## [0.6.12] - 2026-10-25

### Changed

- **Reworked the README.** It's now a short, screenshot-led introduction:
  what the panel does, a quick tour, installing (including the installer's
  questions), trying it safely, and which RTLSDR-Airband you need.
- **New user guide (`docs/guide.md`)** with the per-page detail that was in
  the README, brought up to date: the Overview's SDR windows, per-instance
  sections, the Hardware page's gain advice (warm-up, recorded history),
  every setting, backups and troubleshooting.
- **New screenshots** of every page, taken from real instances and
  regenerated by `scripts/screenshots/run.sh`. Building from source moved
  to DEVELOPMENT.md.

## [0.6.11] - 2026-10-25

### Changed

- **Merged the `prod-feedback` branch into `master` (0.6.9 to 0.6.10).**
  - **`install.sh` asks whether the fork replaces your `rtl_airband` or
    goes alongside it (#14).**
  - **The Overview page is more compact,** and **the instance page
    remembers which sections are open, per instance (#12).**
- Closes #14.

## [0.6.10] - 2026-10-25

### Changed

- **Overview page is more compact (#12).** The summary tiles are slim
  pills with the count and its label on one line. On each instance card,
  Overflows and Failures move up beside the name and running status,
  where there was empty space, and the card is shorter.
- **The instance page remembers which sections are open, per instance
  (#12).** Collapsing a section on one instance no longer carries over to
  the others. Each instance's layout (service account, settings, devices,
  mixers, each device and mixer, logs) is kept in your browser.

## [0.6.9] - 2026-10-25

### Added

- **`install.sh` asks whether the fork replaces your `rtl_airband` (#14).**
  When it finds an `rtl_airband` already installed and you choose to
  install the bundled fork, it now asks:
  - **Alongside** (the default, and what it did before): yours stays, and
    existing instances keep running it. New instances run the fork.
  - **Replace**: your `rtl_airband` path now runs the fork, with the
    original kept as `rtl_airband.pre-fork`. Existing instances switch to
    the fork when they next restart. Later upgrades keep replacing it, and
    `--uninstall` puts the original back.

  Only a plain file under `/usr/local` is replaced, never one from your
  system's packages. `--replace-rtl-airband` and `--separate-rtl-airband`
  choose without asking.

## [0.6.8] - 2026-10-25

### Changed

- **Merged the `instance-page-tests` branch into `master` (0.6.7).**
  - **Page-level tests for Apply live,** and a shared `renderPage` setup
    for testing whole pages (#4).
- Closes #4.

## [0.6.7] - 2026-10-25

### Added

- **Page-level tests for the instance page's Apply live button (#4).**
  - When the button shows: a saved `control_socket_path` and a build with a
    control socket. It stays hidden without one, and on stock rtl_airband.
  - The confirm dialog, and that cancelling sends nothing.
  - The result banner for a fully applied change, a partly applied one,
    and an unreachable or protocol-error reply.
  - A shared `renderPage` test setup (`frontend/test/pages/harness.tsx`)
    renders whole pages for future tests.

## [0.6.6] - 2026-10-25

### Changed

- **Merged the `ui-fixes` branch into `master` (0.6.1 to 0.6.5).**
  - **Decimals can be typed again,** and settings rtl_airband reads as
    whole numbers reject them (#13).
  - **Hardware page gain advice starts from recorded history,** waits for
    two minutes of readings before advising, and lower and raise
    suggestions look different (#10).
  - **The Hardware page links to the instance editor,** opening an SDR's
    device section (#11).
  - **The Overview page has two summary tiles, and each card shows its
    SDRs' usable windows (#12).**
  - **The instance page is reordered, and every section collapses (#12).**
- Closes #10, #11 and #13.

## [0.6.5] - 2026-10-25

### Changed

- **The instance page is reordered, and every section collapses (#12).**
  The order is now Service account, Instance settings, Devices, Mixers,
  Logs. Instance settings has a title, and the Devices and Mixers groups
  show how many each holds. Logs stay collapsed by default, as before. A
  validation issue or a Hardware page link opens whatever it points into,
  even inside a collapsed group.

## [0.6.4] - 2026-10-25

### Changed

- **Overview page reworked (#12).**
  - The four summary tiles are now two: Instances with Running, and Failed
    with Pending restart.
  - Instance cards show each SDR's usable window under its frequencies
    (e.g. "Window 154.370–155.630 MHz"): where a new channel fits without
    an out-of-window warning. It's the same window the validator checks
    against, sent as `deviceWindows` in `/api/instances`.
  - Instance cards drop the Overruns and CPU counters. Overflows and
    Failures sit on the right.

## [0.6.3] - 2026-10-25

### Added

- **The Hardware page links to the editor (#11).** An instance's name opens
  that instance. An SDR's title opens its instance scrolled to that device,
  with its settings expanded. They're ordinary links, so they also open in
  a new tab. Each SDR in `/api/hardware` now carries `configIndex`, its
  position in the config's `devices` list.

### Fixed

- **Jumping to a section scrolls to it once it's open.** Clicking a
  validation issue scrolled before the section expanded, so a long device
  could end up with its settings below the screen. Sections now scroll
  after they open: a tall one to its top, a short one to the middle.

## [0.6.2] - 2026-10-25

### Fixed

- **The Hardware page's gain advice no longer starts from nothing on every
  visit (#10).**
  - The panel now records each live SDR's headroom, noise floor, frequency
    error and gain in its stats database every time it reads them. The
    page loads the last 5 minutes when it opens (`GET
    /api/hardware/history`), so a reload keeps its trends and advice.
  - Readings are also taken every 15 seconds while nobody has the page
    open (`RTL_PANEL_HARDWARE_BACKGROUND_POLL_INTERVAL_MS`; `0` turns this
    off), so the history covers that time too.
  - "Lower gain" now waits for two minutes of readings at the current
    gain, as "Raise gain" already did. Until then the page says
    "Collecting readings…". Samples clipping right now still call for a
    lower gain at once.
- **Lower and raise suggestions look different (#10).** Lowering the gain
  (and fixing the correction) is amber with an arrow. Room to raise the
  gain is blue with an up arrow. Collecting readings is grey.

## [0.6.1] - 2026-10-25

### Fixed

- **Decimal values can be typed again (#13).** Fields that parse as you
  type, such as device gain and the comma-separated scan channel fields
  (frequencies, labels, modulations, per-frequency values), dropped a `.`
  or `,` as soon as it was typed. That made a gain like `37.2`, or a
  second list entry, impossible to enter. These fields now keep what you
  type while it still means the same value.
- **Settings rtl_airband reads as whole numbers now reject decimals.** A new
  `not-whole-number` validation error blocks saving one. A decimal in a Hz
  setting (`centerfreq`, `sample_rate`, `freq`/`freqs`, channel
  `bandwidth`) would be read as MHz, and in the other integer settings
  rtl_airband wouldn't start. Settings the fork takes as decimals (gain,
  soapysdr correction, ampfactor, balance, ctcss, notch, notch_q,
  squelch_snr_threshold, min_rx_seconds) are unaffected. The correction
  and SNR squelch fields also step correctly for decimal values.

## [0.6.0] - 2026-10-25

### Changed

- **Merged the `installer-options` branch into `master` (0.5.1 to 0.5.7).**
  - **`install.sh` keeps an existing install's setup.** A re-run keeps the
    account, instances folder, unit prefix, settings and a hand-edited
    panel unit. A Node.js-era install carries over its account and `.env`.
  - **`install.sh` asks which account runs the panel.** It suggests the
    account your `rtl_airband` services run as.
  - **`install.sh` can install the panel only** (`--panel-only`), with a
    warning about non-fork builds.
  - **Fork-only features are soft-locked on stock rtl_airband.**
    - The panel identifies each instance's build as fork, stock or
      unknown.
    - On a stock build it warns about fork-only settings, blocks the one a
      stock build won't start with, greys them out in the editor, hides
      Apply live and refuses JSON logging.
    - An unidentified build locks nothing.
  - **Bundled RTLSDR-Airband fork v6.5.0,** whose `rtl_airband -v`
    identifies it.
- Closes the install.sh and soft-lock items (section B) of #9.

## [0.5.7] - 2026-10-25

### Changed

- **Bundled RTLSDR-Airband bumped from fork v6.4.0 to v6.5.0**
  (jschmall/RTLSDR-Airband#23). `rtl_airband -v` now prints a
  `Features: fork ...` line, which the panel uses (since 0.5.4) to tell
  the fork from a stock build. Instances running the bundled binary are
  identified by that line rather than the fallbacks.
  - **Config keys:** none new.
  - **Build:** no CMake options or dependencies changed, and
    `airband-static-drivers.patch` still applies.

## [0.5.6] - 2026-10-25

### Added

- **The editor greys out fork-only settings the instance's rtl_airband
  lacks.**
  - **Which fields:** the global stats HTTP, rdio-scanner queue and control
    socket fields; `reserve_channels` and `reserve_inputs`; channel and
    mixer "Enabled"; file outputs' min RX seconds, post-write script and
    rdio-scanner upload; Icecast "Send tx tags"; UDP bit depth; and the
    JSON logging toggle.
  - **How they look:** each is marked "needs the fork" and disabled, unless
    it already holds a non-default value. That value stays editable so it
    can be cleared.
  - **mixer_remote:** the `mixer_remote` output type can't be picked.
  - **Remote inputs:** "Add remote input" is disabled.
  - **Unknown build:** nothing is locked.
- Disabled inputs and checkboxes now look disabled everywhere (dimmed,
  not-allowed cursor).
- **Docs:** the README explains what works on a stock rtl_airband, and
  DEVELOPMENT.md describes the detection and gating.

## [0.5.5] - 2026-10-25

### Added

- **Fork-only settings are checked against the instance's rtl_airband.**
  On an instance known to run a build without a fork feature (a stock
  build, or a fork build without e.g. `rdio_scanner` compiled in),
  validation flags each setting that build doesn't support. It does this
  on save, in the browser while editing, and on "Check config".
  - **Error, blocks saving:** a `mixer_remote` output, which a stock
    rtl_airband won't start with.
  - **Warnings, saying what's lost:**
    - `control_socket_path`
    - `stats_http_address` and `stats_http_port`
    - `rdio_scanner_queue_depth` and an output's `rdio_scanner` uploads
    - `reserve_channels` and `reserve_inputs`
    - `enabled = false` on a channel or mixer, which a stock build runs
      anyway
    - a mixer's `remote_inputs`
    - `post_write_script` and `min_rx_seconds`
    - Icecast `send_tx_tags`
    - UDP `bit_depth`
  - **Unknown build:** nothing extra is checked.
  - **API:** issue code `needs-fork-feature`, from the new
    `airband_validate::validate_config_for`. The browser's wasm validator
    gains `validate_for`.
- **Apply live on a stock build:**
  - The Apply live button is hidden.
  - The change preview says "needs a restart" instead of "applies live".
  - `POST .../apply-live` saves without trying the control socket, with
    reason `stock-rtl-airband`.
- **JSON logging on a stock build:** turning it on is refused, since a
  stock rtl_airband doesn't accept `-j` and wouldn't start.

## [0.5.4] - 2026-10-25

### Added

- **The panel tells which rtl_airband each instance runs.**
  - **API:** `GET /api/instances/{name}/airband` reports the build:
    - `kind`: `fork`, `stock` or `unknown`;
    - `version`;
    - `features`: the fork's capabilities;
    - `binary`: the binary checked, taken from the instance's unit
      `ExecStart=`, else `RTL_PANEL_RTL_AIRBAND_BIN`;
    - `basis`: how it was decided.
  - **How it decides:**
    - the fork's upcoming `Features:` line in `rtl_airband -v`;
    - else a fixed list of fork releases that predate that line (v6.3.0,
      v6.3.1, v6.4.0);
    - else whether the instance's control socket answers, which only the
      fork has.
    - A plain release version without the line counts as stock.
    - Anything ambiguous counts as unknown and locks nothing, e.g. a
      source build such as `v6.2.0-45-g…`, which could be an older fork
      build.
    - `-v` output is cached per binary until the file changes.
- **Instance page:** shows the build next to the unit name.
  - **Stock build:** a banner explains that the basics work but fork-only
    features are limited.
  - **Unknown build:** a softer note.
- `UnitManager::read_unit_file`, for finding the binary a unit runs. Unit
  files are world-readable, so no sudo rule changes.

### Fixed

- `Cargo.lock` on the `installer-options` branch: the version bumps for
  0.5.1 to 0.5.3 also changed three third-party crates (`heck`,
  `dirs-sys`, `windows-strings`) that happened to share the old version
  number, which broke the build. The lock file is restored, and only the
  workspace's own crates are bumped now.

## [0.5.3] - 2026-10-25

### Added

- **`install.sh` can install the panel only.**
  - **Choosing:** in a terminal it asks whether to install the bundled
    `rtl_airband` too, and shows any `rtl_airband` already on the machine
    with its version. `--panel-only` and `--with-rtl-airband` answer up
    front. A re-run keeps the existing install's choice.
  - **What panel-only does:**
    - it doesn't install or upgrade the bundled binary, and leaves a
      previously bundled copy as it was;
    - a new `panel.env` points `RTL_PANEL_RTL_AIRBAND_BIN` at the
      machine's own `rtl_airband`;
    - the installer warns that a build other than the jschmall fork may
      not support every panel feature, and says so if no `rtl_airband` is
      installed yet.
  - **Switching to bundled later:** the installer notes when `panel.env`
    still points new instances at another binary.
  - **Releases:** the release folder no longer needs `bin/rtl_airband`
    for a panel-only install.
  - **"New instances run" line:** the summary now reports the binary
    `panel.env` actually uses.

## [0.5.2] - 2026-10-25

### Added

- **`install.sh` asks which account runs the panel.**
  - **When it asks:** only when run in a terminal without `--user`.
  - **What it shows:** the `rtl_airband` services already on the machine
    and the accounts they run as.
  - **Suggested default:** the existing install's account, else the
    services' account (never root), else `rtl-airband-panel`. A new
    account is created as before.
  - **Mismatch warnings:**
    - when the panel's account differs from the services' account, since
      the control socket, and so Apply live and the Hardware page, only
      answers its own account;
    - when `panel.env`'s `RTL_PANEL_DEFAULT_SERVICE_USER` names a
      different account.
  - **Skipping the prompt:** the new `-y`/`--yes` option takes the
    defaults without asking, for scripted installs.

## [0.5.1] - 2026-10-25

### Fixed

- **Re-running `install.sh` no longer resets an existing install to the
  defaults.** Before, a re-run without the original options rewrote the
  panel's service file as `User=rtl-airband-panel` and rewrote the sudo
  rule for that account and the default unit prefix. It now keeps:
  - **Account:** the existing panel unit's `User=`.
  - **Instances folder and unit prefix:** from `panel.env`.
  - **Options:** `--user`, `--instances-dir` and `--unit-prefix` still
    override all of these.
- **Edited panel service file:** a service file you've edited is left in
  place. The only change is moving it to a new account if you pass
  `--user`.
  - **How edits are detected:** the installer keeps a copy of the unit it
    last wrote, in `/usr/local/lib/rtl-airband-panel/`, so an unedited unit
    from an older release is still updated.
- **Migrating from the Node.js panel:** the installer now carries your
  setup over instead of starting from defaults.
  - **Account:** the old unit's account is kept.
  - **Settings:** the new `panel.env` is built from the old unit's `.env`:
    - your settings carry over, except `RTL_PANEL_FRONTEND_DIST`, which
      the binary no longer needs;
    - relative paths are anchored to the old checkout;
    - the bundled `rtl_airband` and sudo mode are added unless you had set
      them.
- **Docs:** README and DEPLOYMENT.md describe the new upgrade and
  migration behaviour.

## [0.5.0] - 2026-10-25

### Changed

- **Merged the `hardware-polish` branch into `master` (0.4.120 to
  0.4.123).** This wraps up the Hardware page added in 0.4.119:
  - SDRs are sorted by serial number.
  - The frequency-correction advice is clearer: "Set correction to X ppm
    (now Y)", then "Correction OK".
  - New gain advice: lower the gain when peaks near clipping, raise it when
    there's room, snapped to the tuner's gain steps.

## [0.4.123] - 2026-10-25

### Fixed

- `crates/panel/src/hardware.rs` is formatted with `cargo fmt` again: the
  0.4.121 change left one line that CI's format check rejects.

## [0.4.122] - 2026-10-24

### Added

- **Hardware page: suggested gain.** The Headroom tile now gives gain advice,
  based on the smallest headroom in the SDR's last 5 minutes of readings.
  - **Target:** the strongest peak about 6 dB below clipping.
  - **Lowering:** when peaks come within 3 dB of clipping, or samples are
    clipping, it shows "Lower gain to X dB (now Y dB)". When a sample
    clips, it always suggests at least one step down.
  - **Raising:** it suggests "Room to raise gain" only after 2 minutes in
    which no peak came within 12 dB of clipping.
  - **Otherwise:** it shows "Gain OK".
  - **Gain steps:** rtl-sdr suggestions snap down to the R820T/R828D
    tuner's gain steps. Other gains round down to a whole dB.
  - **Gain changes:** readings from before a live gain change are ignored.
  - **Automatic gain:** under AGC, the page only speaks up if it clips.
  - **README:** the Hardware section documents the gain advice, the
    correction advice and the serial-number order.

## [0.4.121] - 2026-10-24

### Changed

- **Hardware page: clearer frequency-correction advice.** The old
  "try correction = X" hint looked stuck: it didn't change after a
  restart with a new correction. It wasn't stuck. X is the absolute
  correction to set, not an amount to add. Setting part of it shrinks the
  error by the same amount, so X stays the same until you reach it.
  - The hint now reads "Set correction to X ppm (now Y)".
  - Once less than 0.75 ppm of error remains, it changes to
    "Correction OK". This threshold also stops the hint flickering at the
    ±0.5 ppm rounding edge.
  - The frequency-error tooltip explains this.
  - The API's `suggestedCorrection` is now `null` once the remaining error
    is under 0.75 ppm.

## [0.4.120] - 2026-10-24

### Changed

- **Hardware page: SDRs are sorted by serial number.** All-digit serials
  come first, in numeric order (leading zeros ignored, so `00000002` sorts
  before `10`). Other serials follow alphabetically, and SDRs without a
  serial come last. Instances are ordered by their first SDR's serial;
  instances with no devices come after the rest.

## [0.4.119] - 2026-10-24

### Changed

- **Merged the `hardware-stats` branch into `master` (v0.4.117 and
  v0.4.118).** `master` now has:
  - the Hardware page, with live per-SDR health: headroom, noise floor,
    frequency error, dropped and clipped samples;
  - `GET /api/hardware`, and the `hardware` topic on `/api/ws`;
  - the bundled RTLSDR-Airband fork at v6.4.0, which adds the `status`
    control-socket command the page reads.

## [0.4.118] - 2026-10-24

### Changed

- **Bundled RTLSDR-Airband bumped from fork v6.3.1 to v6.4.0**
  (jschmall/RTLSDR-Airband#22). The bundled `rtl_airband` now reports
  device health:
  - **Control socket:** a read-only `status` command. This is what turns on
    live readings on the Hardware page added in 0.4.117.
  - **Stats file:** three new series, `device_peak_dbfs`,
    `device_clipped_sample_count` and `channel_freq_offset_hz`.
  - **Unchanged:** no new config settings, and no new CMake options or
    dependencies. The only build change is one new source file,
    `device_stats.cpp`. `packaging/airband-static-drivers.patch` still
    applies unchanged.

## [0.4.117] - 2026-10-24

### Added

- **Hardware page: live health per SDR.** A new "Hardware" section in the
  sidebar has one card per SDR across all instances, updating every second:
  - **ADC headroom**: peak level against full scale, with a meter marked
    OK, low or clipping.
  - **Noise floor**: the median across the SDR's channels.
  - **Frequency error**: the median ppm across channels that have had a
    transmission, with a suggested `correction`.
  - **Dropped (buffer overflow) and clipped samples**: totals and
    per-second rates.
  - **Settings**: center frequency, span, tuner filter, gain and correction.
  - **Channels**: an expandable table of signal, noise, SNR, squelch and
    carrier offset.
  - **Trends**: 5-minute sparklines for headroom, noise floor and frequency
    error.

  Live readings come from the RTLSDR-Airband fork's new read-only `status`
  control-socket command (fork v6.4.0, jschmall/RTLSDR-Airband#22). The
  bundled pin moves to v6.4.0 in a separate commit once that's tagged.
  Instances without `control_socket_path`, or running an older binary,
  show their configured values with the reason they aren't live.
- **`GET /api/hardware`** and an opt-in `hardware` topic on `/api/ws`
  (`{"type":"subscribe","topic":"hardware"}`). The panel only polls
  control sockets while a client is subscribed.
- **`RTL_PANEL_HARDWARE_POLL_INTERVAL_MS`** (default 1000) sets how often
  the live readings refresh.
- **`ControlSocketClient::status`** in `airband-supervisor`, with typed
  `StatusReport`/`DeviceStatus`/`ChannelStatus`/`FreqStatus`. An "unknown
  cmd" reply maps to `StatusResult::Unsupported`.

## [0.4.116] - 2026-10-22

### Changed

- **Merged the `airband-bundle` branch into `master` (v0.4.114 to
  v0.4.115).** This took two merges: pull request #8 brought in v0.4.114,
  and a follow-up merge brought in v0.4.115. `master` now builds release
  downloads with the jschmall/RTLSDR-Airband fork bundled:
  - the fork as a submodule pinned at v6.3.1;
  - a static (musl) `rtl_airband` and panel per architecture (amd64,
    arm64), built by `scripts/build-release.sh` and the Release workflow;
  - `install.sh` for installing, upgrading and uninstalling;
  - README, DEPLOYMENT and DEVELOPMENT docs for release installs.
- **CLAUDE.md:** the branch list no longer names `airband-bundle` as the
  next branch.

## [0.4.115] - 2026-10-22

### Changed

- **Bundled RTLSDR-Airband bumped from fork v6.3.0 to v6.3.1.** v6.3.1 is
  a test-only change (jschmall/RTLSDR-Airband#21): the bundled
  `rtl_airband` behaves the same, and it has no new config settings,
  build options or driver-lookup changes.

### Fixed

- **arm64 release builds no longer fail on emulated (QEMU) machines.**
  The fork's `DiffApplyTest.channel_enabled_diff_calls_channel_enable_disable`
  started with a "disable" request already pending (0 instead of -1). The
  race it caused failed every time under QEMU. This corrects 0.4.114's
  note that arm64 wasn't buildable yet: GitHub's native arm64 runner built
  0.4.114 successfully, and only emulated builds were affected.
- **`scripts/build-release.sh` no longer builds the old fork after a pin
  bump.** It always ran `git submodule update --init`, which resets the
  submodule to the committed pin. A newly checked-out tag that wasn't
  staged yet was silently replaced, and the tarball shipped the previous
  rtl_airband. The script now only initialises the submodule when it's
  missing.

## [0.4.114] - 2026-10-22

### Added

- **Release downloads with a bundled RTLSDR-Airband.** Running
  `scripts/build-release.sh amd64|arm64` produces
  `rtl-airband-panel-vX.Y.Z-linux-<arch>.tar.gz`, which holds:
  - the panel;
  - a static `rtl_airband` built from the jschmall/RTLSDR-Airband fork (now
    a git submodule at `vendor/RTLSDR-Airband`, pinned to v6.3.0);
  - `install.sh`;
  - the docs.

  Both programs are fully static (musl), so they run on any Linux of that
  architecture. The build is in `packaging/Dockerfile`:
  - it runs the fork's 323 unit tests;
  - it refuses a binary with any dynamic dependency;
  - bundled rtl_airband has NFM, rdio-scanner, RTL-SDR and Mirics support,
    with PulseAudio and SoapySDR off.
- **`install.sh`** sets up:
  - a service account in `plugdev`;
  - both programs under `/usr/local/lib/rtl-airband-panel` (linked from
    `/usr/local/bin`, never replacing an `rtl_airband` already there);
  - a udev rule and a DVB-driver blacklist, so dongles work without root;
  - `/etc/rtl-airband-panel/panel.env`, written once and kept on upgrade;
  - a sudoers rule checked with `visudo` before it's installed (optional
    `--unit-prefix` scoping);
  - the panel's service, started and enabled.

  Options: `--listen-all` generates and prints a login password. Re-running
  upgrades in place. `--uninstall` removes the programs and keeps configs,
  settings, stats and instance services. An old Node.js panel unit is
  backed up and replaced. New instances get units that run the bundled
  `rtl_airband` as the panel's account, so the control socket's same-user
  check passes.
- **Release workflow** (`.github/workflows/release.yml`): builds both
  architectures on native GitHub runners for every `v*` tag and keeps them
  as artifacts. Running it by hand publishes a GitHub release, with notes
  taken from this changelog.

  **arm64 isn't buildable yet.** The fork's unit test
  `DiffApplyTest.channel_enabled_diff_calls_channel_enable_disable` has a
  race: it zero-initialises `pending_enable_request` (0 means "disable";
  real code uses -1). It fails every time under QEMU and may fail on native
  arm runners. The fix goes into the fork, followed by a pin bump.

### Changed

- **README:** installing from a release is now the main path; building from
  source is the alternative. "Which RTLSDR-Airband do I need?" explains the
  bundled build.
- **DEPLOYMENT.md:** notes what `install.sh` already does, and covers
  migrating from the Node.js panel with it.
- **DEVELOPMENT.md:** new Releases section covering building, publishing
  and bumping the bundled fork.
- **CLAUDE.md:** fork pin-bump procedure filled in. It no longer claims the
  panel verifies each instance's binary; that check exists
  (`binary_version`) but isn't surfaced yet.

### Fixed

- **Static rtl_airband builds can find their input drivers.** The fork
  looks drivers up with `dlsym()`, which a static binary can't do, so every
  device failed with "unsupported device type".
  `packaging/airband-static-drivers.patch` adds a fallback to the drivers
  linked in. It's applied only in the release build; the fork itself is
  unchanged.

## [0.4.113] - 2026-10-22

### Changed

- **README rewritten for people running the panel, not developing it.** It
  now covers:
  - what the panel does, in plain terms, and which RTLSDR-Airband build you
    need;
  - installing and trying it safely on copies of your configs;
  - day-to-day use: saving vs Apply live vs restart, the change preview,
    pending restarts, passwords, logs, stats, themes;
  - turning on live apply, and combining channels across SDRs;
  - a settings table in user terms;
  - backups and moving to a new machine, with export/import as `curl`
    commands, since there's no UI for them;
  - a troubleshooting section.
- **New DEVELOPMENT.md** for the technical material:
  - layout, building and testing, and the generated files that go stale
    silently;
  - how config files, systemd/sudo, the live-apply prediction and its
    baselines, stats storage, the API and WebSocket, and the security
    guards work;
  - state files, constraints and priorities, and the key tests.
- **CONTRIBUTING.md** slimmed to the pull-request checklist and versioning
  rule, pointing at DEVELOPMENT.md.
- **DEPLOYMENT.md:** the sudo-mode section now explains the unit-name prefix
  itself, since the README no longer covers it. Links to removed README
  sections were fixed.

### Fixed

- **The README no longer lists config import/export as a UI feature;** it
  is only available through the API.
- **The README no longer claims a fork-only setting always stops standard
  RTLSDR-Airband from starting.** Most are ignored; only a few, like
  `mixer_remote` outputs and JSON logging, stop it.

## [0.4.112] - 2026-10-22

### Changed

- **Merged the `rust` branch into `master` (v0.4.103 to v0.4.111).** `master`
  now ships the Rust panel, a single `rtl-airband-panel` binary with the web
  UI built in, in place of the Node.js/TypeScript backend:
  - the parser and validator ports, both verified against the TS
    implementation;
  - systemd, control-socket, stats and log supervision with live-apply
    planning;
  - the axum server with auth and `/api/ws`;
  - the restyled frontend with change preview and live validation.

  See the v0.4.103 to v0.4.111 entries for details. Existing installs: see
  DEPLOYMENT.md, "Migrating from the Node.js panel". In sudo mode the
  sudoers rule must be reinstalled.

## [0.4.111] - 2026-10-22

### Removed

- **The TypeScript backend: `backend/parser`, `backend/validate` and
  `backend/api`.** The Rust panel (`rtl-airband-panel`) replaces it,
  verified by the API parity harness at v0.4.107-v0.4.110 and by testing on
  the live host. The frontend no longer depends on it (v0.4.110). Also
  removed: `scripts/api-parity.mjs` and `scripts/gen-parity-goldens.mjs`
  (both needed the TS backend), the npm workspace entries and root
  scripts for it, and the CI jobs that built, tested and compared it. Its
  recorded output (40 parser and 75 validator goldens) stays as frozen
  regression tests.

### Added

- **`RTL_PANEL_ALLOWED_HOSTS` / `--allowed-hosts`:** extra host names a
  loopback-bound panel answers to. Without it the panel couldn't be used
  behind a reverse proxy on localhost:
  - Passing the browser's `Host` through tripped the DNS-rebinding guard.
  - Not passing it tripped the Origin check on every save, restart and
    WebSocket.

  DEPLOYMENT.md shows the nginx configuration (pass `Host` through, allow
  the name).
- The Vite dev server proxies the `/api/ws` WebSocket too.

### Changed

- **Docs rewritten for the binary.**
  - README: installing, first run, a single configuration table, live apply
    (per-driver limits, the change preview), `mixer_remote` (on the fork's
    `main` since v5.5.0), and new screenshots taken from the sanitized
    fixtures with seeded stats history.
  - DEPLOYMENT.md: service install with `panel.env`, network exposure and
    auth, sudo mode, migrating from the Node.js panel, reverse proxy incl.
    WebSockets.
  - CONTRIBUTING.md and CLAUDE.md: the crate layout, generated files, and
    the versioning rule (root + frontend `package.json` + workspace
    `Cargo.toml`).
- **Example unit:** `deploy/rtl-airband-panel.service` now runs the binary
  (it was the Node.js unit).
- CI is now a `frontend` job (tests, build) and a `rust` job (fmt, clippy,
  tests, generated-type drift, wasm build).

### Fixed

- **A `dest_port` rewrite no longer predicts a restart.** The panel rewrites
  an integer `dest_port` as a string (rtl_airband reads both identically),
  and the change preview counted that as a change. On a mixer's
  `udp_stream` output that meant "Needs a restart" for an edit that changed
  nothing.

## [0.4.110] - 2026-10-22

### Added

- **Live validation in the editor, run by the server's own validator
  compiled to WebAssembly** (new `crates/airband-wasm`). Errors appear in
  the validation banner and as a clickable "N errors to fix before saving"
  note in the action bar while you edit, before any Save or Check. The note
  jumps to the first error. Results from an actual save or check (incl.
  conflicts) still take priority. The module is 416 KB (154 KB compressed),
  loads only on the editor page, and lives in `frontend/src/generated/wasm`.
  Rebuild it with `scripts/build-wasm.sh`. Where WebAssembly can't load, live
  validation is simply off.
- **Frontend types generated from Rust (ts-rs).** `cargo test` writes the
  config, validation, unit-status and plan types plus the shared constants
  (sample rates, FFT limits, the usable-window threshold) to
  `frontend/src/generated`, and `frontend/src/types/config.ts` re-exports
  them under the names the UI uses. The frontend no longer imports anything
  from `backend/parser` or `backend/validate`, which unblocks removing them.
  CI fails if the committed types drift from the Rust model, and checks the
  WebAssembly crate still builds.
- **gzip/brotli compression** of panel responses (the SSE log stream is
  excluded).

### Changed

- The panel's Content-Security-Policy allows `'wasm-unsafe-eval'` so the
  browser can run the validator.
- Release builds use LTO, a single codegen unit and stripped symbols.
- README: building the Rust panel no longer needs `npm run build:deps`.

## [0.4.109] - 2026-10-22

### Added

- **README: "Rust panel: download, build, and run"**, covering:
  - getting the source (branch or tag);
  - build tools: Rust 1.85+, a C compiler, and Node 20+ to build the UI;
  - the build order (frontend first, because Cargo embeds `frontend/dist`
    at compile time);
  - a read-only first run in mock mode against a copy of the instance
    configs;
  - installing as a systemd service in place of the Node.js panel, with
    `panel.env`, the required sudoers update, migrating existing state, and
    the service user live apply needs;
  - the settings that are new or changed versus the TypeScript backend;
  - what to include when reporting problems.

  Every step was checked on a fresh clone: the clean build, then the mock-mode
  first run serving the embedded UI.
- **`deploy/rtl-airband-panel-rust.service`**, an example unit for the
  binary, reading settings from `/etc/rtl-airband-panel/panel.env`.
- **`.env.example`:** the Rust-only settings (auth, default service
  user/group, control-socket timeout, frontend override).

### Fixed

- **`RTL_PANEL_ALLOW_UNAUTHENTICATED` accepts `1/0`, `yes/no`, `on/off`.**
  Previously only `true`/`false` worked, and any other value aborted startup
  with a parse error.

## [0.4.108] - 2026-10-22

### Changed

- **Frontend restyle, after TrunkRecorder/trunk-recorder-pro's layout (no
  code copied).**
  - **Navigation:** a left rail with Overview and Stats, plus every instance
    with a round status light (green running, amber starting/stopping, red
    failed, grey idle) and a "pending" chip. It becomes a slide-over drawer
    on phones.
  - **Instance list:** search moves into the rail. The per-row
    Restart/Rename/Delete links move to the instance page header.
  - **App-wide banners:** an alert when the server can't be reached, and a
    "Saved but not running yet" banner that lists those instances with a
    one-click "Restart all" (`POST /api/instances/restart-pending`).
  - **Overview page:** replaces the welcome table with fleet totals
    (instances, running, failed, pending) and a card per instance showing
    status, uptime, frequency count and range, and its problem counters,
    highlighted when nonzero.
  - **Instance header:** live status, uptime, unit name and
    pending state.
  - **Editor actions:** they stay pinned to the bottom of the page.
- **Theme system.** Tailwind's slate/sky/emerald/amber/red palettes now
  resolve to CSS variables (`src/index.css`, `tailwind.config.js`), so every
  existing component follows one theme. Dark stays the default, and a light
  theme follows the OS setting or can be forced from the rail footer
  ("Auto/Dark/Light theme", remembered per browser). Status colors are
  reserved for status.
- **Live updates over `/api/ws`.** Unit status changes are merged in place
  and any client's change triggers a refetch, so the 20 s poll drops to a
  60 s safety net while connected. The rail footer shows Live / Polling /
  Offline. Against a backend without the push channel (the TS API) it keeps
  polling as before.

### Added

- **Change preview in the editor.** While there are unsaved edits, or a
  saved config that isn't running yet, the action bar shows the server's
  prediction: "Can be applied live", "Needs a restart", or "already has this
  configuration". Expandable details list what goes live, what needs a
  restart, and which channels or devices a live apply briefly interrupts.
  The matching button (Apply live vs Save and restart) becomes the primary
  one. Hidden against backends without `/plan`.
- **`frequencies` on each instance in `GET /api/instances` (Rust panel):**
  distinct active channel frequencies in Hz, used by the overview cards.
- Frontend tests for the change preview and the theme preference.

### Fixed

- **A pending save on an instance the panel never started no longer
  previews as "already running" (Rust panel).** The first time the panel
  overwrites a config it has no baseline for, it records the replaced file
  as what's running (if nothing was pending).
- **The mock unit manager reports real timestamps.** It used to report
  placeholder ones, so mock-mode uptimes read "294 days".

Verified with headless-Chromium screenshots (dark, light, phone width)
against the Rust panel serving 12 real deployment configs in mock mode,
plus browser-driven flows:
- a gain edit previews as live;
- adding a global change flips the preview to restart;
- "Restart all" clears the pending banner;
- served by the TS backend, the same frontend falls back to polling with
  no preview and no page errors.

## [0.4.107] - 2026-10-22

### Added

- **`crates/panel`: the Rust panel server (`rtl-airband-panel` binary).**
  It replaces `backend/api` with the same REST API: every route, JSON shape,
  status code, ETag/If-Match behavior, `_matchIndex` secret pairing, and SSE
  log stream. The existing React frontend works against it unchanged. It
  reads and writes the same instances-directory state (`.pending-restarts.json`,
  `.instance-options.json`, `.backups/`) and the same stats DB schema, so it
  can take over an existing deployment in place. Settings use the same
  `RTL_PANEL_*` env vars and flags.
  - Built on axum. The release build is a single 12 MB binary with the
    frontend and SQLite built in.
  - `scripts/api-parity.mjs` starts both backends in mock mode on copies of
    the same instances directory and sends them 54 identical requests:
    reads, saves, conflicts, validation failures, secret restoration,
    live apply, options, restart, rename, create, import, stats, metrics and
    delete. Responses and the files left on disk match exactly. A new
    `api-parity` CI job runs it.
- **Live-apply planning in the API.**
  - New `POST /api/instances/:name/plan` predicts what applying an edited
    config would do, without writing it.
  - Save (without restart) and apply-live responses now carry a `plan` with
    the method, live changes, restart-only changes, interruptions and
    `baselineKnown`.
  - The panel records each instance's started/applied config under
    `.running/`, so predictions compare against what the process actually
    loaded, including `reserve_channels` capacity from its last start.
- **`/api/ws` push channel:** a hello on connect, `health` snapshots whenever
  a unit's status changes, and `instance-changed` after every mutation.
  Clients that fall behind are disconnected so they resync. The frontend
  doesn't use it yet.
- **Authentication and request hardening.**
  - Optional HTTP Basic auth (`RTL_PANEL_PASSWORD`, `RTL_PANEL_USERNAME`).
    The panel refuses to listen on a non-loopback address without it unless
    `--allow-unauthenticated` is passed. `/api/health` stays open for
    monitors.
  - State-changing requests and WebSocket upgrades with a foreign `Origin`
    are refused.
  - A loopback-bound panel only answers loopback `Host` names (DNS-rebinding
    guard).
  - Rate limits are kept from the TS API: 300/min per IP, 60/min per
    mutating route.
  - helmet-equivalent security headers, minus HSTS and
    upgrade-insecure-requests, which break plain-HTTP LAN access.
- **`RTL_PANEL_DEFAULT_SERVICE_USER` / `_GROUP`:** the default `User=`/
  `Group=` for generated instance units when no per-instance override is
  set. The default is empty, the same as before. Set it to the panel's own
  user so live apply's control socket accepts the panel.

### Fixed

- **Pending-restart is no longer cleared by a live apply that missed
  changes.** It is cleared only when `reload_diff` skipped nothing *and* the
  prediction found nothing restart-only. The TS panel cleared it whenever
  `reload_diff` reported nothing skipped, even for changes `reload_diff`
  silently ignores (any global setting, a mixer's outputs, device serial,
  ...), so the panel reported those changes as applied when they weren't.

## [0.4.106] - 2026-10-22

### Added

- **`crates/airband-supervisor`: controlling rtl_airband instances from
  outside the process.** This is the Rust replacement for `backend/api`'s
  systemd, control-socket and stats layers.
  - `UnitManager` trait, ported from `SystemdAdapter`, with two
    implementations:
    - `SudoSystemctl`: scoped by unit-name prefix, with argv pinned by a
      test to match `deploy/rtl-airband-panel.sudoers`.
    - `MockUnits`: records calls instead of touching the system.
  - `status_many` covers every unit in one `systemctl show` call.
  - Journal reading and following. rtl_airband's `-j` JSON log lines are
    unwrapped into level + message.
  - Control-socket client: `reload_diff`, plus `retune`, `set_gain`,
    `set_sample_rate`, `set_bandwidth`, `set_correction`,
    `channel_enable`/`channel_disable` and `mixer_enable`/`mixer_disable`.
  - Stats reader, from `stats_filepath` or the fork's `stats_http`
    endpoint. It skips unchanged files and has size and time caps.
  - Rendering instance unit files, and parsing an existing unit's
    `ExecStart` to find which binary and config an instance actually runs.
  - `rtl_airband -v` version detection, a per-instance keyed mutex, and
    instance-name rules.
- **Live-apply vs restart prediction (`plan_change`).** Before a config is
  written, it predicts whether `reload_diff` can apply the change live or the
  instance's unit must restart, and which channels or devices a live apply
  briefly interrupts. It mirrors the fork's `compute_and_apply_diff()`
  (v6.3.0), including its channel-signature rules: values are rendered with
  C++ `%g` (6 significant digits), and literal types matter. It also covers
  what `reload_diff` drops without reporting:
  - Anything outside its scope: global settings, a mixer's own outputs and
    filters, and device serial/buffers/reserve_channels.
  - Per-driver setters that return ENOTSUP: mirisdr has no live
    gain/bandwidth/correction, and soapysdr has no live correction (and
    refuses live sample_rate).
  - Float `correction`/`bandwidth` values, which `reload_diff` misreads as MHz.
  - Edits smaller than its float signature precision.

  Added channels are checked against `reserve_channels` headroom from the
  config the process started with. On all 12 real deployment configs, an
  unchanged re-save is correctly predicted as "no change" and a gain edit as
  live.
- **`cargo run -p airband-supervisor --example plan -- running.conf next.conf`**
  (or `--resave running.conf`), a dev tool that prints the prediction as JSON.

### Fixed

- **The example sudoers rule now allows the panel's status call.** The
  status query requests `ActiveEnterTimestamp` (and now `--timestamp=utc`),
  but the rule only allowed `ActiveState`/`SubState`. sudo matches arguments
  literally, so every status check in sudo mode was refused.

## [0.4.105] - 2026-10-22

### Added

- **`crates/airband-validate`, a Rust port of `backend/validate`.** All 30
  checks are ported with the same issue codes, paths, message text
  (numbers formatted the way JavaScript does), and issue order.
  `compute_bin` and the RTLSDR-Airband/librtlsdr constants are exported
  for later frontend use.
- **TS-parity golden tests for the validator.** `scripts/gen-parity-goldens.mjs`
  now also records `backend/validate`'s `{ errors, warnings }` for 75 inputs:
  both fixtures, the parser corpus, and 59 new validator corpus files in
  `crates/airband-validate/tests/corpus/`. Those files exercise every check,
  including boundary values, and trigger all 59 of the TS validator's issue
  codes. The Rust validator reproduces every golden exactly. CI's golden
  drift check now covers these too.
- **New Rust-only checks.** They run after the ported checks, so configs
  without these settings get the same output as the TS validator.
  - `stats_update_interval` must be > 0.
  - Global `split_*_file_time` settings must satisfy RTLSDR-Airband's
    constraint: `split_min_file_time` >= 1.0, `split_max_file_time` >
    `split_min_file_time`, and `split_max_idle_time` > 0.
  - A file/rawfile output that overrides any of those settings must satisfy
    the same constraint, using the global or default value for the ones it
    doesn't set. An invalid global is reported once, not once per output.
  - Split settings on a mixer's outputs are errors.
  - Split settings without `split_on_transmission` are warnings (ignored).
  - Every unrecognized setting kept verbatim gets a warning
    (`unknown-setting-preserved`). A channel's `squelch` gets
    RTLSDR-Airband's own deprecation warning instead (`squelch-deprecated`).
- **Checked against the same 12 real deployment configs as v0.4.104.** The
  TS and Rust validators produce identical results for all 12: no errors,
  no warnings.
- **`cargo run -p airband-validate --example check -- <file.conf>`**, a dev
  tool that prints a config's validation result as JSON in the golden format.

## [0.4.104] - 2026-10-22

### Added

- **Checked the Rust parser against 12 real deployment configs (not
  committed; they contain credentials).** The TS and Rust parsers produce an
  identical domain model and byte-identical written files for all 12. A
  key-by-key comparison of each original file with the panel's rewrite of
  it shows all 3,475 settings kept with the same meaning: none missing, none
  added, none changed. The only differences are comments, whitespace, and
  float-MHz values written as integer Hz, which rtl_airband reads
  identically. None of the 12 contain settings the panel doesn't model.
- **New corpus case `ok-live-coverage.conf`** for the four setting
  combinations the real configs use that the fixtures didn't cover:
  `disable` on mixer and udp_stream outputs, and `disable`/`send_tx_tags` on
  a mixer's own icecast output. Its golden is recorded from the TS parser
  like the others.
- **`cargo run -p airband-config --example dump -- <file.conf>`**, a dev
  tool that prints the Rust parser's view of a config (domain model, written
  text, and syntax trees) in the same JSON shape as the parity goldens, for
  checking real configs against the TS parser.

## [0.4.103] - 2026-10-22

First commit on the `rust` branch (Rust rewrite; see CLAUDE.md).

### Added

- **Cargo workspace with `crates/airband-config`, a Rust port of
  `backend/parser`.** It includes the libconfig tokenizer, recursive-descent
  parser, AST and serializer, plus the domain model and the AST↔domain
  mapper. Field handling, check order and error text match the TS
  implementation, and number formatting reproduces JavaScript's `Number`
  rules (`jsnum.rs`), so written files are byte-identical.
- **TS-parity golden tests.** `scripts/gen-parity-goldens.mjs` records the
  TS parser's domain JSON, serialized text, AST-level re-serialization, or
  error message for each of 39 inputs: both fixtures plus 37 corpus snippets
  in `crates/airband-config/tests/corpus/` covering every output type, scan
  lists, device types, globals, number/string literal forms, and 24
  error paths. `tests/parity.rs` requires the Rust port to reproduce every
  golden exactly. CI regenerates the goldens from the TS parser and fails if
  they drift.
- **Unrecognized settings are kept instead of dropped.** Every group in the
  Rust domain model carries `unknown_settings`, written back verbatim after
  the group's known scalar fields. The TS parser deletes any key it doesn't
  model when it saves, including RTLSDR-Airband's own newer keys; that is
  intentionally not ported.
- **RTLSDR-Airband v5.5/v6.3 config fields, modeled in the Rust domain
  model only:** global `stats_update_interval`, plus global and per-output
  (file/rawfile) `split_min_file_time`, `split_max_file_time`,
  `split_max_idle_time` and `split_include_transmission_start`. Validation
  rules for these come with the Rust validate port.
- **A `rust` CI job** that runs `cargo fmt --check`, `clippy -D warnings`
  and `cargo test`. CI now also runs on pushes to the `rust` branch.

## [0.4.102] - 2026-10-22

### Changed

- **CLAUDE.md now reflects the project's new direction: the panel ships
  with, and develops against, a pinned build of the jschmall/RTLSDR-Airband
  fork instead of supporting arbitrary vanilla builds.** Fork-only features
  (control-socket live reload, reserve_channels, rdio_scanner,
  mixer_remote, send_tx_tags, stats_http, `-j`) are now first-class.
  Control-socket live apply is the preferred path for changes the fork can
  apply in-process, and a single-unit restart remains the fallback. SIGHUP
  is still never used. Also documents the planned Rust rewrite (Cargo
  workspace layout, trunk-recorder-pro as a design reference), the
  `rust` / `airband-bundle` branch strategy, the global version-tag
  namespace check before every bump, and the existing decision that the
  parser regenerates whole files and drops comments. Documentation only;
  no code changes.

## [0.4.101] - 2026-08-29

### Added

- **Device edit page shows an at-a-glance channel frequency-range summary.**
  Above each device's channel list, a new line shows the lowest/highest
  configured channel frequency (e.g. "Channels: 146.8000–147.0000 MHz")
  alongside the device's usable tuning window (e.g. "device window:
  146.2700–147.5300 MHz") — useful for spotting free room when adding a new
  channel. The window figure reuses `backend/validate`'s
  `checkFrequencyWindow` formula exactly (its `SOFT_BW_THRESHOLD` constant
  is now a public export for this purpose), so it can never disagree with
  that check's own `frequency-out-of-window` warning. Scan-mode devices show
  the occupied range across their scan list but no window, matching that
  check's own exclusion (no fixed capture window in scan mode). New pure
  helpers `channelFrequencyRangeHz()`/`deviceUsableWindowHz()` in
  `frontend/src/lib/frequency-range.ts`.

## [0.4.100] - 2026-08-29

### Changed

- **Reworked the Stats page layout.** The signal/squelch chart now sits at
  the top of the page (below the instance/channel/range pickers), since
  it's the most useful info at a glance; the device counters and output
  stats sections both moved below it and are now collapsible, collapsed by
  default, using the shared `Collapsible` component instead of (for output
  stats) a bespoke local toggle.
- **Device counters are now a table, not a tile grid.** The old
  `BufferHealthTile`/`StatTile` grid is replaced by a new
  `DeviceCountersTable`: one row per device, one column per device-scoped
  counter (columns derived from whatever metrics are actually present, so a
  new device metric just becomes a new trailing column), with a small
  process-wide caption below the table for metrics with no `device` label
  (currently just CPU time).
- **Output stats labeling is friendlier.** Device-channel group titles now
  show the channel's configured label when it has one, falling back to
  "Channel N" (position among that device's enabled channels) instead of
  raw "Device X, Channel Y" indices; metric names throughout (device
  counters table and output stats cards) use a new `friendlyMetricLabel()`
  plain-English map instead of the naive title-cased metric name, falling
  back to the old title-casing for anything not in the map.

### Fixed

- Migrating the output stats group cards onto the shared `Collapsible`
  component surfaced a narrow-viewport layout bug: a long group title could
  wrap onto two lines while the summary line (rendered as a flex sibling,
  not inside the title's own wrapping flow) vertically centered into the
  gap between them, visually overlapping the title. Fixed by keeping the
  group title on one line with truncation instead of wrapping.

## [0.4.99] - 2026-08-09

### Fixed

- **Stage 4 (final) of the deferred `React.memo` editor-tree refactor
  (item 7, tracked in #7): mixer level.** `MixerEditor` is now wrapped in
  `React.memo` and takes a new required `mixerIndex` prop; `ConfigEditor`'s
  mixers list passes it three stable `useCallback` handlers (keyed by
  `uiKeyOf`, looked up via `configRef`) instead of a fresh
  `onChange`/`onRemove`/`onDuplicate` closure per mixer per render,
  mirroring Stage 1's device-level treatment (including the
  name-blanking-on-duplicate special case). Editing one mixer's field no
  longer re-renders its sibling mixers. Verified live against a 3-mixer
  fixture: only the edited mixer re-rendered; duplicate/remove round-
  tripped correctly (3→4→3) with the blank-name-on-duplicate behavior
  intact.

  This closes out the item 7 rollout across all four levels (device,
  channel, output, mixer) of the config editor tree. `MixerRemoteInputFields`
  (the small `remote_inputs` list) and `OutputEditor`'s 7 per-type field
  sub-components remain intentionally un-memoized — see #7 for the
  reasoning.

## [0.4.98] - 2026-08-09

### Fixed

- **Stage 3 of the deferred `React.memo` editor-tree refactor (item 7,
  tracked in #7): output level.** `OutputEditor` is now wrapped in
  `React.memo` and takes a new required `outputIndex` prop; `ChannelEditor`,
  `ScanChannelEditor`, and `MixerEditor` each pass it three stable
  `useCallback` handlers (keyed by `uiKeyOf`, looked up via a new
  per-component ref at call time) instead of a fresh
  `onChange`/`onRemove`/`onDuplicate` closure per output per render. The
  `onCopyToChannel` wrapper closure (`(target) => onCopyOutputToChannel(output, target)`,
  recreated per output per render at all three call sites) is gone too —
  `OutputEditor` now takes `onCopyOutputToChannel` directly and supplies
  `output` itself, so the already-stable instance-wide handler can be
  passed straight through unwrapped.
- **Fixed `ChannelEditor`/`ScanChannelEditor`'s `copyTargets`**, which was
  a plain `.filter()` over `channelTargets` computed fresh in the render
  body — a new array reference every render regardless of content, which
  alone defeated `OutputEditor`'s new `React.memo` for every output in a
  channel whenever any field in that channel changed. Now `useMemo`'d.
  Found the same way as the `onRevealSecret` fix in v0.4.96: a live
  render-count check against a channel with 4 outputs showed all 4
  re-rendering on a single-output edit until this was fixed, then only
  the edited one.

## [0.4.97] - 2026-08-09

### Fixed

- **Stage 2 of the deferred `React.memo` editor-tree refactor (item 7,
  tracked in #7): channel and scan-channel level.** `ChannelEditor` and
  `ScanChannelEditor` are now wrapped in `React.memo`, and `DeviceEditor`
  passes `ChannelEditor` three stable callbacks (keyed by `uiKeyOf`,
  looked up via a new `deviceRef` at call time) instead of a fresh
  `onChange`/`onRemove`/`onDuplicate` closure per channel per render.
  Editing one channel's field (e.g. bandwidth, CTCSS, label) no longer
  re-renders its sibling channels. Verified live: only the edited
  channel re-rendered on a non-identifying field edit; editing a
  channel's frequency/label, or reordering channels, still correctly
  cascades to every channel in the instance, because `channelTargets`
  (the instance-wide "copy output to channel…" list) encodes each
  channel's current index and label, so those two kinds of edits
  legitimately invalidate it for everyone — not a memoization gap.

## [0.4.96] - 2026-08-09

### Fixed

- **Stage 1 of the deferred `React.memo` editor-tree refactor (item 7 from
  the 0.4.94 performance pass, tracked in #7): device-level memoization.**
  `DeviceEditor` is now wrapped in `React.memo`, and `ConfigEditor`'s
  devices list passes it three stable callbacks (keyed by each device's
  `uiKeyOf` identity, looked up via `configRef` at call time) instead of a
  fresh `onChange`/`onRemove`/`onDuplicate` closure per device per render.
  Editing one device's field no longer re-renders every other device in
  the instance. Verified live against a 3-device fixture instance:
  React-render-count instrumentation confirmed only the edited device
  re-rendered after this change (both siblings re-rendered on every
  keystroke before it).
- **`InstanceEditPage`'s `revealSecret` callback is now a stable
  `useCallback`** instead of a plain function re-created every render.
  This was an unrelated-looking prop (`onRevealSecret`) that silently
  defeated the `React.memo` work above for every device, since a
  memoized component still re-renders if *any* prop's identity changes,
  not just the ones this refactor targeted directly — found via the live
  verification above, not by static reading.

## [0.4.95] - 2026-08-09

### Added

- **Merged `mixer_remote_input` into `master`.** Brings in the whole
  feature set documented in the 0.4.91–0.4.94 entries directly below: the
  `mixer_remote` output type and mixers' `remote_inputs` block for
  cross-instance mixer routing, plus the config-cache/prune-interval/
  tokenizer backend performance fixes and the frontend re-render fan-out
  fixes from the 0.4.94 performance pass. `master` hadn't diverged since
  the previous merge (`dynamic_reload`, v0.4.90), so this merge commit is
  simply versioned one past `mixer_remote_input`'s own highest number
  (0.4.94) rather than reconciling two independent sequences.

## [0.4.94] - 2026-08-09

### Fixed

- **Eliminated the redundant per-instance config re-parsing that was the
  likely cause of periodic CPU spikes on multi-instance deployments.**
  `ConfigStore` had no cache, so every stats-poll tick (every 15s) and every
  `GET /instances` call re-read and re-parsed **every** instance's `.conf`
  file from disk, even though nothing had changed — with N instances
  configured, that's N full libconfig-style parses every 15-20 seconds,
  clustered into the same event-loop tick. `ConfigStore` now caches each
  instance's parsed config keyed on the file's mtime/size, invalidating only
  on an actual write, rename, or external change.
- **Fixed a roughly-quadratic tokenizer bug.** The number/identifier token
  branches did `source.slice(i)` on every single token — re-copying the
  entire remainder of the file each time — making one full parse cost scale
  with file size squared rather than linearly. Replaced with a sticky (`y`
  flag) regex that matches in place. This compounds with the cache fix above:
  every parse that does still happen (cold cache, first load) is now cheap
  too.
- **Decoupled the stats DB prune pass from the poll interval.** `prune()`
  (a `DELETE` over the whole samples table, an anti-join `DELETE` over
  series, and an incremental vacuum — all synchronous, all blocking the
  event loop) ran unconditionally on every single stats-poll tick regardless
  of whether anything was actually expired. It now runs on its own cadence,
  `RTL_PANEL_STATS_PRUNE_INTERVAL_MS` (default 1 hour, new CLI flag
  `--stats-prune-interval-ms`), independent of `RTL_PANEL_STATS_POLL_INTERVAL_MS`.
- **Stopped the frontend's background instance-list poll from cascading a
  re-render through the whole app shell every 20 seconds regardless of
  whether anything changed.** `InstanceListContext` now compares the freshly
  polled list against the current one and only replaces state (and thus only
  changes the context value's identity) when something actually differs.
- **Memoized `InstanceEditPage`'s unsaved-changes check**, which did two full
  `JSON.stringify` passes over the whole instance config on every render,
  including renders caused by the unrelated background list poll while a
  user was mid-edit.
- **Merged `InstanceHealthOverview`'s independent 20s poll timer into the
  same clock `InstanceListContext` already runs**, instead of two
  independently-phased timers producing app re-renders roughly every 10
  seconds on average.
- **Removed `StatsPage`'s redundant `listInstances()` fetch** — it now reads
  from the same shared `InstanceListContext` every other page already uses,
  instead of duplicating the request (and, pre-cache-fix above, duplicating
  a full re-parse of every instance's config) on every mount.
- Fixed an unstable array-index React key on the Stats page's device-counter
  tiles; stabilized `ConfigEditor`'s `channelTargets`/copy-to-channel handler
  so they don't change identity on every keystroke.

## [0.4.93] - 2026-08-07

### Fixed

- **Corrected an inaccurate "always requires a restart" claim for
  `mixer_remote` outputs.** Traced against three new commits on the fork's
  `mixer_remote_input` branch (`5821116`, `a6bc9e3`, `61ed62e`): a memory
  leak fix confirmed that editing or removing a `mixer_remote` output on
  an *existing* channel was always meant to apply live via the existing
  generic channel-edit path (`reserve_channels` headroom), exactly like
  any other output type — it was only ever restart-only because of the
  leak bug, now fixed upstream. Only a mixer's `remote_inputs` entries
  remain genuinely restart-only (RTLSDR-Airband connects those slots once,
  at startup, with no live-apply primitive at all — separately confirmed
  by the fork's `reload_diff` now correctly detecting and reporting a
  changed `remote_inputs` block under "skipped, needs restart" instead of
  silently no-op'ing). Updated the `mixer_remote` output tooltip and both
  the "New config fields" bullet and the dedicated "Cross-instance mixer
  input" README section to reflect this split accurately. No functional
  panel code changes were needed — the panel already applies whatever
  `reload_diff` reports generically, with no live-appliable classification
  table of its own to update.

## [0.4.92] - 2026-08-07

### Changed

- Gave the 0.4.91 `mixer_remote`/`remote_inputs` feature its own top-level
  README section ("Cross-instance mixer input") instead of a single bullet
  buried in the `dynamic_reload` live-apply writeup — it's an unrelated
  fork branch and deserved its own explanation of the transport, the
  sending/receiving config syntax, and the cross-mixer duplicate-route
  validation, rather than reading as a footnote to live-apply.

## [0.4.91] - 2026-08-07

### Added

- **`mixer_remote` output type and mixers' `remote_inputs` block.** Lets a
  mixer in one RTLSDR-Airband instance absorb a live audio input streamed
  from a channel in a *different* instance's process, over a same-host,
  same-user Unix domain socket — useful for combining channels from
  separate SDR instances into one mixed stream on hosts that run several
  instances. On the sending side, any channel (device or a mixer's own
  embedded channel) can add a `mixer_remote` output (`dest_path`,
  `stream_id`); on the receiving side, a mixer's new `remote_inputs` list
  reserves one input slot per entry (`listen_path`, `stream_id`, optional
  `ampfactor`/`balance`/`label`). Fork-only — requires an RTLSDR-Airband
  build from `jschmall/RTLSDR-Airband`'s `mixer_remote_input` branch. No
  live-creation path: adding, removing, or editing either side always
  requires a restart, even on an otherwise Apply-live-capable instance.
  Also fixes the mixer-input stats numbering (`buildMixerLookups()`) to
  account for `remote_inputs` entries claiming the first N input indices on
  a mixer, ahead of channel-routed `type: "mixer"` inputs, matching the
  fork's `parse_mixers()`-before-`parse_devices()` connection order.

## [0.4.90] - 2026-08-06

### Added

- **Merged `dynamic_reload` into `master`.** Brings in the whole live-apply
  feature set documented in the 0.4.79–0.4.89 entries directly below: the
  `control_socket_path`/`enabled`/`reserve_channels`/`reserve_inputs`/
  `bandwidth` config fields, the **Apply live** button and its
  `reload_diff`-backed live-apply path (centerfreq, sample_rate, gain,
  tuner bandwidth, correction, channel/mixer enable, and channel
  add/edit/remove within reserved headroom), the retryable-vs-restart-
  required failure split, the per-instance live-apply cooldown, and the
  `serviceUser`/`serviceGroup` opt-in instance options the control
  socket's UID check requires. Requires an RTLSDR-Airband build from the
  fork's now-merged-to-`main` `dynamic_reload` branch — see that repo's
  [PR #18](https://github.com/jschmall/RTLSDR-Airband/pull/18).
- Reconciles the two independent version sequences `master` and
  `dynamic_reload` had been keeping since `dynamic_reload` branched off
  (see the 0.4.76 entry's note below) — this merge commit is versioned
  past both sides' highest prior number (`master` at 0.4.78,
  `dynamic_reload` at 0.4.89) rather than continuing either chain alone.

## [0.4.89] - 2026-08-06

### Changed

- **Rewrote the README's `dynamic_reload` section** to cover the full
  current feature set instead of its original, now-stale snapshot. Fixes
  the same "sample rate always needs a restart" claim already corrected in
  the in-app dialog (0.4.88) — it was still wrong here too. Adds: the new
  `bandwidth`/`correction` config fields, an explicit "what Apply live can
  push live" list (centerfreq, sample_rate, gain, bandwidth, correction,
  channel/mixer enable, channel add/edit/remove), a "Failure behavior"
  note explaining the retryable-vs-restart-required split (0.4.85) so a
  transient hardware failure isn't confused with something that needs a
  restart, explicit guidance that `control_socket_path` is an arbitrary
  but must-be-unique-per-instance path (prompted by a real question about
  running 12 concurrent instances — a same-path collision fails closed
  and silently, not with a crash), the 1s live-apply cooldown (0.4.84),
  and the `centerfreq_retune_failure_count` metric (0.4.83). Also brings
  the "what's not here yet" standalone-command list up to date
  (`set_correction`/`set_sample_rate` existed but weren't listed).

## [0.4.88] - 2026-08-06

### Added

- **Device-level `bandwidth` (rtlsdr tuner bandwidth) support**, tracking the
  fork's `dynamic_reload` branch commits `80ee2bc` (live tuner bandwidth
  control), `686b283` (live frequency correction), and `343be38` (live
  `sample_rate` change). `correction` and `sample_rate` were already modeled
  and needed no new fields; `bandwidth` — an rtlsdr-only device-level key,
  distinct from the pre-existing per-channel `bandwidth` (a post-demod audio
  filter) — was entirely missing. Added to the parser domain model
  (`backend/parser/src/domain.ts`), its libconfig mapper read/write
  (`mapper.ts`), the API's independent request-body shape validator
  (`backend/api/src/config-shape.ts` — caught by the existing
  `config-shape-parity` test, which round-trips the `fork-features` fixture
  through both parsers and diffs the result), a `bandwidth >= 0` check
  (`backend/validate/src/checks/device-requirements.ts`, mirroring
  RTLSDR-Airband's own `rtlsdr_parse_config()` rejection), and a new
  rtlsdr-only field in `DeviceEditor.tsx` (cleared/restored on device-type
  switch, same as `buffers`/`serial`/`index`). Unlike `centerfreq`/
  `sample_rate`, RTLSDR-Airband reads this key via a plain `(int)` cast, not
  `parse_anynum2int()` — no float-means-MHz shorthand — so the mapper
  deliberately uses `optionalNumber`, not `optionalHzNumber`; a dedicated
  round-trip test locks this in.

### Fixed

- **"Apply live?" confirmation copy still claimed `sample rate` always needs
  a restart.** True before `343be38`; now live-appliable like everything
  else in that list. Updated `InstanceEditPage.tsx`'s confirm dialog to
  match, and added `bandwidth`/`correction` to the same list.

## [0.4.87] - 2026-08-06

### Fixed

- **`sudo` mode's CLI log garbling, and a missing `journalctl` sudoers
  grant.** After 0.4.86's `pino-pretty` fix, foreground CLI logs still
  showed periodic gaps mid-stream in `sudo` mode — a run of blank
  characters roughly the width of the previous line, then the next log
  line continuing mid-row. Root cause: `sudo`, on its own, never respects
  piped stdio for a password prompt — it opens `/dev/tty` directly and
  writes there regardless of how the child's stdin/stdout/stderr are
  redirected, specifically so a prompt can't be silently hidden. Every
  `sudo systemctl`/`journalctl`/`tee`/`rm` call `SudoSystemctlAdapter`
  (`backend/api/src/systemd/sudo-adapter.ts`) shells out to was missing
  `-n`, so a call that couldn't authenticate without a prompt — which,
  for `journalctl`, was *every* call, since the shipped
  `deploy/rtl-airband-panel.sudoers` example only ever granted
  `systemctl`/`tee`/`rm`, never `journalctl` — would have `sudo` write its
  prompt straight to the controlling terminal, uncoordinated with and
  interleaved into this process's own stdout writes. Only reachable at a
  real foreground terminal (a controlling tty to write to at all);
  invisible under systemd, matching exactly how the symptom was
  originally reported. Added the missing `RTL_PANEL_JOURNALCTL` grant to
  the sudoers template, and `-n` to every `sudo` invocation the adapter
  makes, so any future sudoers gap fails as a clean, piped, loggable
  error instead of ever reaching for `/dev/tty` again.

## [0.4.86] - 2026-08-06

### Added

- **Pretty, single-line logging when running the API directly from a
  terminal.** `backend/api`'s Pino logger (`app.ts`) previously always
  emitted raw NDJSON, regardless of how the process was started. Each
  entry genuinely was one newline-terminated line, but the JSON is long
  enough that it visually wraps across terminal rows during interactive
  CLI use (`npm start --workspace=backend/api` in the foreground), which
  read as hard-to-follow, spaced-out logs. Added a `pino-pretty`
  transport (`singleLine: true`, colorized, short timestamps), enabled
  only when `process.stdout.isTTY` is true and no `logFile` override is
  set — never under systemd (no TTY there; goes to the journal as before)
  and never when `RTL_PANEL_LOG_FILE`/`--log-file` is set (stays raw
  NDJSON, since that path must remain machine-readable).

## [0.4.85] - 2026-08-06

### Fixed

- **`LiveApplyBanner` no longer tells the user to restart right next to a
  message saying not to.** The RTLSDR-Airband fork's `dynamic_reload`
  branch (commit `743ccde1`) fixed `reload_diff` under-reporting retune
  failures as `"applied"`: `compute_and_apply_diff()` now waits for the
  demod thread to actually confirm a centerfreq change before reporting
  it, and a confirmed hardware failure lands in `skipped_requires_restart`
  with a message ending "no restart needed, retry reload_diff" — a case
  that array never carried before. The panel's `LiveApplyBanner`
  (`frontend/src/pages/InstanceEditPage.tsx`) had a single hardcoded
  header ("N still need a restart:") above the raw list of messages,
  which now directly contradicted this new message's own text. Added
  `classifySkippedRequiresRestart()` (`frontend/src/lib/live-apply.ts`),
  splitting on the fork-guaranteed "no restart needed" substring (locked
  in by the fork's own `test_live_reconfig.cpp` regression test), so
  genuinely restart-required items and transient/retryable failures each
  get their own section with accurate copy. `pendingRestartStore`
  semantics are unchanged — it already tracked "on-disk config not yet
  fully reflected in the running process," which is still true for the
  retryable case; only the UI copy was wrong.

## [0.4.84] - 2026-08-06

### Added

- **A 1-second per-instance cooldown on live-apply (`reload_diff`)
  requests.** `applyConfigLive` (`backend/api/src/instance-service.ts`)
  has no dedicated "retune" command — every call writes the whole config
  and asks the running process to `reload_diff` it, and the fork's diff
  mechanism (see 0.4.82) can cascade into retuning several devices from a
  single call. Nothing previously stopped back-to-back calls against the
  same instance (a stuck retry loop, a fast double "Apply live", scripted
  misuse) from firing faster than hardware can recover from a transient
  retune fault — the kind the fork's `centerfreq_retune_failure_count`
  metric (0.4.83) already tolerates as non-fatal, but not instantaneous.
  `InstanceService` now tracks the last `reload_diff` attempt per
  instance name in memory and skips the socket call — while still writing
  the config to disk, same as any other live-apply outcome — if another
  attempt on the same instance lands within 1000ms, reporting
  `liveApply: { attempted: false, reason: "cooldown" }`. The frontend's
  `LiveApplyBanner` (`frontend/src/pages/InstanceEditPage.tsx`) shows this
  as a distinct amber "applied too recently" message rather than the
  generic red failure banner. This is a defense-in-depth safety floor, not
  a fix for a known bug — a real-world stress test (400 live retunes over
  2 minutes against actual hardware) already ran with zero issues.

## [0.4.83] - 2026-08-06

### Changed

- **Added a tooltip for the fork's new `centerfreq_retune_failure_count`
  metric.** The RTLSDR-Airband fork's `dynamic_reload` branch (commit
  `b165376`) stopped a transient hardware retune/gain/bandwidth failure
  from marking a device's input as failed (previously this could cascade
  into the whole process exiting if it was the last running device) and
  started emitting a per-device `centerfreq_retune_failure_count` counter
  alongside the existing `buffer_underrun_count`/`buffer_overflow_count`
  metrics. The panel's stats parsing and per-device tile rendering are
  already fully generic (no metric allowlist), so the new metric showed
  up automatically — this just adds an entry to
  `DEVICE_METRIC_TOOLTIPS` (`frontend/src/lib/stats-descriptions.ts`) so
  it gets an explanatory tooltip like its siblings instead of falling
  back to a bare titleized name. No control-socket or config-schema
  change on the panel side: the fork commit didn't change any command
  names, request/response shapes, or file formats the panel depends on.

## [0.4.82] - 2026-08-06

### Changed

- **Documentation/copy updated to reflect that live channel edit and
  removal now work via `reload_diff`, not just tail append.** The
  RTLSDR-Airband fork's `dynamic_reload` branch generalized its diff
  mechanism from "compare channel counts" to "find the longest common
  prefix by content, tear down and rebuild everything after the point of
  divergence" — so adding, removing (anywhere in a device's channel list,
  not just the tail), and editing an existing channel's fields can now all
  apply live, within `reserve_channels` headroom, no restart. The panel
  never predicted this client-side to begin with (it always just fires the
  bare `reload_diff` command and displays whatever the running process
  reports back), so no behavior changed here — only the copy that
  undersold what's possible: the Apply-live confirm dialog
  (`InstanceEditPage.tsx`), the `README.md` `dynamic_reload` section, and
  `DEVICE_TOOLTIPS.reserveChannels`. The README's `dynamic_reload` section
  also gained a `reserve_inputs` bullet (v0.4.80) and dropped its now-
  inaccurate "no elevated privileges needed" claim in favor of describing
  the new `serviceUser`/`serviceGroup` setting (v0.4.81).

## [0.4.81] - 2026-08-06

### Added

- **Opt-in `serviceUser`/`serviceGroup` instance options, so the generated
  systemd unit can set `User=`/`Group=`.** The RTLSDR-Airband fork's own
  docs now spell out a requirement that was previously undocumented on the
  panel side: its `dynamic_reload` control socket's `SO_PEERCRED` check
  requires an *exact* UID match against the daemon's own `getuid()`, so a
  unit left to run as root (the default when `User=`/`Group=` are unset,
  which is every unit this panel has generated until now) locks out any
  non-root client — including this panel's own `reload_diff` calls, i.e.
  the entire Apply live feature. Added a new `serviceUser`/`serviceGroup`
  pair to `InstanceOptions` (`backend/api/src/instance-options-store.ts`),
  threaded through `UnitTemplateOptions`/`renderUnitFile`
  (`backend/api/src/unit-template.ts`) and every call site in
  `instance-service.ts`, following the exact same opt-in, per-instance,
  never-defaulted pattern `jsonLogging` already established — this is
  never turned on implicitly, since the panel has no way to know what
  account an operator's deployment actually uses. A new "Service account"
  section in the frontend (`InstanceServiceAccount.tsx`, next to the
  existing Logs/JSON-logging section) edits both fields and warns inline
  when the instance's config sets `control_socket_path` but no account is
  configured — the exact failure mode this closes.

## [0.4.80] - 2026-08-06

### Added

- **`reserve_inputs` mixer config field, matching the RTLSDR-Airband fork's
  `dynamic_reload` branch fix for a mixer-input live-append data race.**
  The fork's `mixer_connect_input()` used to grow a mixer's input array
  with an unconditional `realloc` that was only safe during single-threaded
  startup — a real use-after-free once a dynamically-appended channel's
  `type: "mixer"` output could reach it post-startup via `reload_diff`.
  The fix sizes headroom upfront via a new mixer-level `reserve_inputs`
  int (default 0), finalized once after startup connections, mirroring
  `reserve_channels`' device-level headroom model. `reserve_inputs` is now
  modeled end-to-end: parsed/serialized in `backend/parser`, validated in
  `backend/validate` (negative values rejected as errors, matching the
  fork's own startup-time rejection), and editable per mixer in the
  frontend's MixerEditor, right alongside Highpass/Lowpass.

## [0.4.79] - 2026-08-04

### Added

- **`reserve_channels` device config field, matching the RTLSDR-Airband
  fork's `dynamic_reload` branch support for live channel add.** The fork
  now lets an operator append a channel to a multichannel device's
  `channels` list and pick it up live via the existing `reload_diff`
  control-socket command (no restart), as long as the device was started
  with spare `reserve_channels` headroom and the addition is a pure tail
  append. `reserve_channels` is now modeled end-to-end: parsed/serialized
  in `backend/parser`, validated in `backend/validate` (negative values,
  and non-zero values on scan-mode devices, are rejected as errors —
  matching the fork's own startup-time rejections), and editable per
  multichannel device in the frontend's DeviceEditor. The Apply live
  button's confirm-dialog copy and the `dynamic_reload` README section are
  updated to reflect that channel-count changes are no longer always
  restart-only.

## [0.4.77] - 2026-08-04

### Changed

- **Reverted `send_tx_tags` (v0.4.75) from this branch.** It was mistakenly
  committed to `dynamic_reload` instead of `master` — it's unrelated to
  this branch's `reload_diff` work. Landed on `master` instead as v0.4.76.

## [0.4.74] - 2026-08-02

### Added

- **README section documenting this branch's `dynamic_reload` integration.**
  A new top-level "🧪 `dynamic_reload` branch" section explains the
  `control_socket_path`/`enabled` config fields, the new Apply live button,
  what's deliberately out of scope (the control socket's five other
  live-control commands), and that this branch requires an RTLSDR-Airband
  build from the fork's `dynamic_reload` branch specifically.

## [0.4.73] - 2026-08-02

### Added

- **`dynamic_reload` branch: initial support for the RTLSDR-Airband fork's live
  retune/reconfiguration control socket, via its `reload_diff` command.** The
  fork's `dynamic_reload` branch adds a same-host-only Unix domain control
  socket (gated behind a new `control_socket_path` config option) so a running
  instance can pick up some config changes without a full systemd restart.
  This is a **separate long-lived branch, not merged to `master`** — the fork
  feature itself isn't upstream yet, and the socket protocol is not something
  older/non-fork rtl_airband builds understand.
  - New `control_socket_path` top-level config field, and a new per-channel/
    per-mixer `enabled` field (distinct from the existing `disable`: `disable`
    permanently skips allocating the channel/mixer, `enabled = false` still
    allocates it but starts it live-off so it can be toggled on later without
    a restart). Both round-trip through the parser and are editable in the UI.
  - New `POST /instances/:name/apply-live` endpoint and matching **Apply
    live** button (shown only when the instance's saved config has
    `control_socket_path` set): writes the config, then asks the running
    process's control socket to live-apply whatever it safely can via
    `reload_diff`, reporting back what applied vs. what still needs a restart.
    Falls back gracefully (saves to disk, same as a restart-free save) if the
    socket is unreachable or the running process doesn't support it.
  - New `backend/api/src/control-socket/` module (`UnixControlSocketClient`)
    speaks the fork's newline-delimited JSON wire protocol directly; no
    privileged proxy needed since the panel's backend runs as the same uid as
    the rtl_airband instances it manages.
  - Deliberately out of scope for this branch: the control socket's other five
    commands (`retune`, `set_gain`, `set_bandwidth`, `channel_enable`/
    `channel_disable`, `mixer_enable`/`mixer_disable`) and any granular
    per-field live-control UI — only the coarser `reload_diff` path is wired
    up for now.
## [0.4.78] - 2026-08-04

### Changed

- **Icecast output form layout.** "Send tx tags" now sits to the left of
  "Send scan freq tags", and both checkboxes are grouped in the same row
  as the TLS dropdown (vertically centered against it) instead of
  "Send tx tags" falling into its own row below. Purely visual — no
  effect on the underlying config or validation.

## [0.4.76] - 2026-08-04

_Note: v0.4.73–v0.4.75 are used by the separate `dynamic_reload` branch
(not merged to `master`); this branch's version jumps from 0.4.72 to
0.4.76 to keep `vX.Y.Z` tags globally unique across both lines._

### Added

- **`send_tx_tags` icecast output option.** Supports the fork's new
  per-transmission Icecast metadata tagging (PR #16): pushes a channel's
  (or, for a mixer, whichever source channel is currently talking)
  configured label as the stream's title metadata when a transmission
  starts, clearing it when it ends. Independent of the existing
  `send_scan_freq_tags` and works on plain multichannel channels and
  mixers — rejected by a new validation check when set on a scan-mode
  channel's icecast output, mirroring the fork's own config-parse-time
  rejection.

## [0.4.72] - 2026-08-01

### Fixed

- **Stats page showed a flood of tiles, one per channel per output-failure
  metric.** v0.4.71 gave `output_overrun_count`/output-failure counters a
  collapsed per-mixer card when labeled `{mixer, output}`, but the
  `{device, channel, output}`-labeled variant (a channel's own
  icecast/file/lame/udp_stream/pulse output with no mixer involved) still
  fell through to the generic flat `StatTile` grid -- with several channels
  each reporting several of these counters, that grid exploded into dozens
  of tiles. `MixerStats` is renamed `OutputStats` and now groups all three
  shapes (mixer, device+channel, and the label-less process-wide
  `rdio_scanner_*` counters) into the same collapsed-by-default,
  expand-for-detail cards, so the Stats page scales with channel count
  again instead of channel count × metric count.

## [0.4.71] - 2026-08-01

### Added

- **Output-failure counters from the RTLSDR-Airband fork's "failure/health
  counters for every output type" change** (`icecast_disconnect_count`,
  `icecast_backlog_exceeded_count`, `lame_encode_failure_count`,
  `file_write_failure_count`, `udp_stream_dropped_packet_count`,
  `pulse_underflow_count`, `pulse_overflow_count`, `pulse_disconnect_count`,
  `rdio_scanner_queue_drop_count`, `rdio_scanner_upload_failure_count`) are
  now recognized throughout the panel. `InstanceStatsSummary` gains a new
  `outputFailureTotal` field (sum of the actual-failure subset, excluding
  the backlog-exceeded/underflow/overflow counters that are subsets or
  expected under normal load) shown as a new **Output failures** column on
  the landing-page instance health dashboard. Every new metric also has a
  tooltip on the Stats page.

### Fixed

- **Mixer-attached output counters (icecast/lame/file/udp_stream/pulse) were
  silently dropped from the Stats page.** Any sample carrying a `mixer`
  label was routed to `MixerStats` for its own section, but `MixerStats`
  only recognized `output_overrun_count`/`input_overrun_count` and threw
  everything else away. Mixer cards now show every other mixer/output
  counter in their expanded view, plus a collapsed-state failure count.
- **`StatTile`'s label/sublabel overlapped and wrapped illegibly for
  device+channel+output-labeled samples** (e.g. `Udp Stream Dropped Packet`
  paired with `Channel 0, Device 0, Output 1`) -- the fixed-width sublabel
  forced the label into a narrow column, wrapping every word onto its own
  line. Surfaced by testing the new output-failure counters, the first
  metrics to combine a long title with a long device+channel+output
  sublabel in the generic tile fallback. The top row now wraps the sublabel
  onto its own line instead of squeezing the label.

## [0.4.70] - 2026-08-01

### Changed

- **Device-counter tile layout on the Stats page.** `StatTile` and
  `BufferHealthTile` now put the device/mixer sublabel (e.g. "Device 0") on
  the same top row as the stat name instead of below the value, freeing the
  bottom of the tile for the number itself.
- **`process_cpu_seconds_total` is now rounded to the nearest hundredth on
  the Stats page** (`formatCpuSeconds()`, already used for the same metric
  on the landing-page dashboard since v0.4.69), instead of showing the raw
  unrounded value.

## [0.4.69] - 2026-08-01

### Added

- **CPU (s) column on the landing-page instance health dashboard.** `InstanceHealthOverview`
  now shows each instance's `process_cpu_seconds_total`, rounded to the nearest hundredth
  (`formatCpuSeconds()` in `stats-format.ts`), rendered neutral (not amber-highlighted --
  it's informational, not a problem counter) and as "—" for instances whose build doesn't
  report it yet.

### Changed

- **Combined `buffer_overflow_count` and `buffer_underrun_count` into one "Buffer Health"
  tile per device on the per-instance Stats page**, instead of two separate tiles a reader
  had to mentally correlate -- the two are meant to be read together (see the v0.4.68
  tooltip note: a device where Underrun goes flat while Overflow climbs signals CPU
  saturation rather than USB/host starvation). New `BufferHealthTile` component; the
  combined description lives in `BUFFER_HEALTH_TOOLTIP` (`stats-descriptions.ts`).
- **Both counters in that tile render compactly** (`formatCompactCount()`, e.g. `48213` ->
  "48.2K", `1432905` -> "1.4M") with the exact value one hover away via a tooltip
  (`exactCount()`, thousands-separated). `buffer_underrun_count` in particular is expected
  to climb continuously under healthy operation (see its tooltip), so on a long-uptime,
  rarely-restarted instance the raw counter would otherwise grow into an unreadable
  multi-million-value string.

## [0.4.68] - 2026-08-01

### Added

- **Display support for the two new stats-file metrics added upstream in the
  `jschmall/RTLSDR-Airband` fork** (`buffer_underrun_count{device}` and the
  label-less `process_cpu_seconds_total`, commit `3babde1`). The stats
  pipeline (Prometheus-text parser, SQLite store, `/instances/:name/stats/*`
  API) is already metric-agnostic, so both flow through unchanged; this adds
  the presentation-layer pieces that are hand-authored per metric: tile
  tooltips in `stats-descriptions.ts` explaining what each one means
  (`buffer_underrun_count` climbs steadily under healthy load and should be
  read as a trend, not an absolute value -- correlate a flat trend against a
  climbing `buffer_overflow_count` to spot CPU saturation vs. USB/host
  starvation), and a `titleCaseMetric()` fix so a `_total`-suffixed metric
  name renders as "Process Cpu Seconds" instead of literally including
  "Total". `process_cpu_seconds_total` is also notable as the first
  label-less (non-device, non-channel) sample the Stats page's device-tile
  grid renders -- the existing generic rendering path already tolerated this
  correctly, so no frontend structural change was needed, just a test
  proving it. Deliberately not added to the landing-page
  `InstanceHealthOverview` rollup: that table's amber-on-nonzero styling is
  for problem counters, and `buffer_underrun_count` is expected to be
  nonzero constantly under normal operation, so it would flag every healthy
  instance.

## [0.4.67] - 2026-07-31

### Added

- **At-a-glance instance health dashboard on the landing page.** `WelcomePage`
  now renders `InstanceHealthOverview` -- a table of every managed instance
  (name, status, uptime, active-since, buffer overflows, output overruns) --
  instead of a static placeholder, when at least one instance exists (a
  brand-new deployment with zero instances still sees the original "select
  an instance"/"+ New instance" hints, centered). Status/uptime ride along
  on the already-polled shared instance list; the buffer-overflow/output-
  overrun columns poll the new `GET /instances/stats-summary` on the same
  `AUTO_REFRESH_MS` cadence used everywhere else. Both count columns render
  neutral at 0 and amber once nonzero, so problem instances stand out
  without scanning every row.
- **`frontend/src/lib/time-format.ts`.** `formatUptime()` (e.g. "3h 22m",
  "5d 1h", "—" if never active) and `formatDateTime()` (e.g.
  "2026-07-31 14:03", "Never" if unset) -- small, dependency-free
  formatters shared by the new dashboard.

This completes the landing-page instance health dashboard (#3) -- sections
A (v0.4.65) and B (v0.4.66) landed in prior commits.

## [0.4.66] - 2026-07-31

### Added

- **`GET /instances/stats-summary`.** A JSON sibling of `GET /metrics`:
  one call returns every managed instance's rolled-up problem-metric
  totals -- `bufferOverflowTotal` (sum of `buffer_overflow_count` across
  all devices), `outputOverrunTotal` (sum of `output_overrun_count`
  across *both* device- and mixer-labeled series -- RTLSDR-Airband emits
  this metric either way depending on whether a mixer feeds that
  device's output), and `inputsDroppingCount` (count of
  `input_overrun_count` series currently nonzero, not their sum).
  `StatsService.latestSummaries()` reuses the same
  `configStore.list()` + `statsStore.latest(name)` loop `metricsText()`
  already runs. `stats-summary` is reserved alongside `export`/`import`/
  `restart-pending`/`health` so it can never collide with a real
  instance name.

Section B of the landing-page instance health dashboard (#3) -- the
dashboard UI itself lands in a follow-up commit.

## [0.4.65] - 2026-07-31

### Added

- **`UnitStatus.activeEnterTimestamp`.** Both `SudoSystemctlAdapter` and
  `MockSystemdAdapter` now report when a unit last transitioned to active --
  the same underlying data point as both "uptime" (`now - this`) and "last
  (re)started at". `SudoSystemctlAdapter` requests `ActiveEnterTimestamp`
  alongside the existing `ActiveState`/`SubState` properties and parses
  systemd's raw timestamp format into ISO 8601, falling back to `undefined`
  on an empty (never-active) or unparseable value. `MockSystemdAdapter`
  stamps a fresh timestamp on `start()`/`restart()` and preserves the
  previous one across `stop()`, matching real systemd (which doesn't clear
  `ActiveEnterTimestamp` when a unit stops).
- **`InstanceSummary.status`.** `GET /instances` (`InstanceService.listInstances()`)
  now includes each instance's systemd status, fetched via one batched
  `statusMany()` call for the whole list rather than one call per instance --
  same reasoning as `getAllHealth()`'s existing batching (v0.4.64): avoids
  reintroducing N `sudo systemctl show` invocations per request.

### Changed

- **`InstanceSidebar` reads status from the shared instance list** instead
  of polling `GET /instances/health` separately -- now that `GET /instances`
  carries status directly, the sidebar's own fetch was a redundant second
  request every refresh cycle. `GET /instances/health` /
  `InstanceService.getAllHealth()` remain as a standalone endpoint for other
  callers.

First step of the landing-page instance health dashboard (#3, section A) --
the dashboard itself lands in a follow-up commit.

## [0.4.64] - 2026-07-31

### Added

- **`RTL_PANEL_LOG_FILE` / `--log-file`.** The panel's own Pino logger can
  now write NDJSON to a definable file path instead of stdout. Only
  relocates the panel's own request/audit/warn/error logging -- it has no
  effect on `sudo`'s own PAM session-accounting lines under `sudo` systemd
  mode, since those are written by the OS's `sudo`/PAM stack directly to
  syslog, independent of the panel's process.

### Changed

- **Batched the sidebar's background health poll into one `sudo systemctl
  show` call per cycle instead of one per instance.** Previously, every
  ~20s refresh fanned out `GET /instances/:name/health` once per instance
  (`InstanceSidebar.tsx`), and under `sudo` systemd mode each of those was
  its own `sudo systemctl show <unit>` subprocess -- with N instances, that
  meant N sudo invocations every poll cycle, each logging its own PAM
  session-open/session-close pair plus a command-audit line to syslog (3N
  lines per cycle). `SystemdAdapter` gained `statusMany(units)`, backed in
  `SudoSystemctlAdapter` by a single `systemctl show unit1 unit2 ...` call
  (systemd prints each unit's properties back-to-back, in argument order,
  separated by a blank line), and a new `GET /instances/health` /
  `InstanceService.getAllHealth()` return every instance's status in one
  response. The sidebar now calls that once per refresh instead of fanning
  out -- syslog volume from this path no longer scales with instance count.

## [0.4.63] - 2026-07-31

### Reverted

- **Reverted v0.4.62's channel drag-handle alignment change.** That fix
  measurably centered the handle against the title, but the user
  preferred the channel list's previous look and asked to put the
  broader alignment/padding cleanup on hold. `Collapsible.tsx`,
  `ChannelEditor.tsx`, and `DeviceEditor.tsx` are back to their v0.4.61
  state (the `dragHandle` slot on `Collapsible` is gone).

## [0.4.62] - 2026-07-31

### Fixed

- **Channel drag handle is now exactly centered against its channel's title,
  at any header height.** It previously lived in a sibling column outside
  the channel's card (`DeviceEditor.tsx`), vertically positioned by a
  hand-tuned margin measured against one specific (collapsed, single-line)
  row height -- confirmed via real pixel measurement to be off by several
  pixels, and it would have drifted further whenever a header wrapped to
  two lines or the channel was expanded, since the margin was fixed but
  the sibling row's height wasn't. `Collapsible` (shared by every
  Device/Channel/Output/Mixer header) now takes an optional `dragHandle`
  slot rendered inside its own header row, so it's `items-center`-aligned
  with the title by the same flexbox that already aligns everything else
  in that row -- correct by construction, not by tuning. Verified live:
  0px difference between the handle's and title's vertical centers, both
  collapsed and expanded.

## [0.4.61] - 2026-07-31

### Changed

- **README caught up to recent functionality.** Added: the mobile/tablet
  responsive layout (Section M), instance create/rename/delete as an
  Operations feature (renaming/deleting restarts or stops the unit, and
  the panel warns first), the structured JSON log format toggle, the
  RTL-SDR sample-rate range check, and the fork's optional
  `stats_http_address`/`stats_http_port` HTTP endpoint (a separate
  mechanism from the panel's own disk-polling). Also fixed two stale
  "requires the `rdio_api` branch" references — that branch was merged to
  the fork's `main` a while ago; it now just says "this fork" (which is
  what the link already pointed to).

## [0.4.60] - 2026-07-31

### Changed

- **Raised the mutating-route rate limit from 20/min to 60/min.** This
  tier (`MUTATING_ROUTE_OPTS` in `backend/api/src/routes.ts`) covers
  save/restart/rename/create/delete/bulk-restart/import/options-patch,
  and — since Fastify registers one parameterized route per action, not
  one per instance name — each action's budget is shared across every
  instance in the deployment, not per-instance. 20/min was too tight for
  legitimate multi-instance batch work (restarting most of a ~12-instance
  deployment in one sitting, or several saves during a tuning session);
  60/min gives real headroom for that while still tripping within
  seconds on an actual runaway or malicious client. The global read-only
  tier (300/min) is unchanged.

## [0.4.59] - 2026-07-31

Section M, Phase 4 (GitHub issue #2) -- the last phase of the mobile
layout plan.

### Changed

- **Channel drag-and-drop now has a real touch input path.** Replaced the
  single `PointerSensor` with separate `MouseSensor`/`TouchSensor`
  registrations so each input modality gets its own activation
  constraint -- touch gets a 150ms press-and-hold + 5px tolerance (so a
  vertical swipe-to-scroll on the channel list isn't mistaken for a
  drag-start), mouse keeps the existing instant 4px-distance constraint.
  Registering `PointerSensor` alongside a `TouchSensor` was considered and
  rejected: modern touchscreens fire both pointer and touch events for
  the same gesture, so the two sensors would race for the same
  interaction rather than cleanly dividing the work. Also enlarged the
  drag handle's padding (`p-2` → `p-3`) closer to the ~44px touch-target
  guideline. Verified live with both real mouse-drag (regression check)
  and emulated touch-drag (Chromium touch events via CDP) reordering
  channels correctly.

This closes out Section M -- all four phases of the mobile-friendly
layout plan (issue #2) are shipped.

## [0.4.58] - 2026-07-31

Section M, Phase 3 (GitHub issue #2) -- the largest phase of the mobile
layout plan: the sidebar is now reachable below `md:`.

### Added

- **Sidebar → slide-over drawer below `md:`.** The fixed-width resizable
  sidebar (`TwoPaneLayout.tsx`) is now entirely absent from the layout
  below `md:` (not just visually hidden) and replaced by a hamburger
  button in the header (new, `App.tsx`) that opens `InstanceSidebar.tsx`
  -- unchanged -- inside a slide-over drawer with a dimming backdrop.
  Closes three ways: the drawer's own ✕ button, clicking the backdrop, or
  Escape (which also returns focus to the hamburger, matching
  `PendingRestartIndicator`'s existing popover convention); also
  auto-closes on any route change, so picking an instance from the drawer
  takes you straight to it. New `frontend/src/state/MobileNavContext.tsx`
  shares the open/closed state between the header (which owns the
  hamburger) and `TwoPaneLayout` (which owns the drawer) -- they aren't
  otherwise in a parent/child relationship, since the header sits above
  the routed `<Outlet>`. No open/close animation for now -- immediate
  show/hide, kept deliberately simple with no new transition/animation
  pattern introduced for a single call site.

## [0.4.57] - 2026-07-31

Section M, Phase 2 (GitHub issue #2): the top header now stacks below
`md:` instead of squeezing the search box down to nothing.

### Changed

- **Header/search now stack on narrow viewports.** Below `md:`, the
  actions row (pending-restart pill + search) drops to its own full-width
  line under the title instead of sharing a row with it; the search input
  grows to fill that row (`min-w-0 flex-1`) instead of staying pinned at
  a fixed 192px. Unchanged at `md:` and wider -- single row, search back
  to its fixed compact width next to the pill. No hamburger/nav control
  added yet -- that's Phase 3, once there's an actual drawer for it to
  open.

## [0.4.56] - 2026-07-31

Section M, Phase 1 (GitHub issue #2): the app's dense field grids are now
responsive below a single `md:` (768px) breakpoint -- the first step
toward a usable mobile layout, ahead of the sidebar/header work in the
phases that follow.

### Added

- **Responsive grid constants** (`responsiveGrid2`/`3`/`4` in
  `frontend/src/components/styles.ts`) swapped into the ~15 non-responsive
  `grid-cols-2/3/4` occurrences across `ChannelEditor`, `ScanChannelEditor`,
  `OutputEditor`, `DeviceEditor`, `MixerEditor`, and (by hand, since their
  gap/container classes don't cleanly fit the shared constants)
  `ConfigEditor`'s two global-settings grids. Stacks to one column below
  `md:` (two, for the densest 4-up channel-field grid, since those labels
  are short enough to still read fine 2-across even on a phone);
  unchanged at `md:` and wider.

### Fixed

- **Every `Collapsible` header (Device/Channel/Output/Mixer/Logs) could
  squeeze its own title button to zero width on a narrow viewport.**
  Found empirically while testing Phase 1 at real phone/tablet widths, not
  in the original design review: the header row's `headerActions` cluster
  (Disable checkbox + Duplicate/Remove buttons) had no wrap strategy, so
  on a narrow screen it could force the adjacent `flex-1` title button
  down to 0px -- unclickable and invisible, not just cramped. Added
  `flex-wrap` to `Collapsible`'s header row (one shared fix for every
  caller) and to five other section-header rows with the same unwrapped
  `flex items-center justify-between` shape (`ConfigEditor`'s
  Devices/Mixers headers, `MixerEditor`/`ScanChannelEditor`/`ChannelEditor`'s
  Outputs headers, `InstanceEditPage`'s title row). Also fixed
  `DeviceEditor`'s channel-filter input, which had a fixed `w-56` that
  caused real horizontal overflow rather than wrapping; it's now
  `w-full sm:w-56`.

## [0.4.55] - 2026-07-31

### Added

- **RTL-SDR sample rate is now a dropdown of common rates (in MSPS), not a
  free-text Hz field.** Researched against librtlsdr's own documented valid
  ranges (rtl-sdr.h: 225001-300000 Hz or 900001-3200000 Hz, with a dead zone
  in between that the driver rejects) and RTLSDR-Airband's `input-rtlsdr.cpp`
  (which does no upfront validation itself -- it just passes the value
  through to the driver). The dropdown offers a curated list of common
  in-range rates plus "Default" and "Custom…" (free-text, for any other
  in-range value); selecting a value outside the curated list keeps the
  field in Custom mode rather than snapping back. MiriSDR and SoapySDR keep
  today's plain Hz free-text field unchanged -- MiriSDR has no documented
  valid-rate range in either this project or the RTLSDR-Airband fork, and
  SoapySDR's valid rates are proven hardware-dependent
  (`input-soapysdr.cpp` queries `SoapySDRDevice_getSampleRateRange` against
  the live connected device), so no fixed list is possible without hardware
  access this panel doesn't have.
- **New backend validation: RTL-SDR sample_rate in librtlsdr's dead zone is
  now a save-blocking error**, not just the existing `> 16000` floor check
  (which is a RTLSDR-Airband-imposed floor, unrelated to and much looser
  than librtlsdr's own hardware constraint). `RTLSDR_SAMPLE_RATE_DEAD_ZONE`/
  `RTLSDR_COMMON_SAMPLE_RATES_HZ` (`backend/validate/src/rtlsdr-defaults.ts`)
  are shared between this new check and the frontend dropdown, so they can't
  drift apart. MiriSDR/SoapySDR are deliberately exempt from the new
  dead-zone check, for the same reason they keep free-text input.

## [0.4.54] - 2026-07-31

### Added

- **Duplicating a channel now briefly highlights the new copy.** A bright
  ring appears around the just-duplicated channel's box so it's obvious
  which one is new among the rest of the list, fading out after ~2.5s.
  Scoped to channel duplication only (not device/mixer/output).

### Changed

- **Renaming an instance now warns that it restarts the instance.** Rename
  had no confirmation at all, unlike every other restart-triggering action
  in the app (delete, restart, save-and-restart, the JSON-logging toggle) --
  `renameInstanceLocked` unconditionally stops the old unit and starts the
  new one whenever the name actually changes. The new confirm only fires
  when the name is actually changing, matching the backend's own no-op
  short-circuit for an unchanged name.

## [0.4.53] - 2026-07-31

### Fixed

- **"Copy to channel…" now matches the Escape-to-dismiss / focus-return
  convention every other popover in the app follows.** The inline picker
  (added v0.4.32) had no keyboard dismissal and no `aria-expanded`/
  `aria-haspopup` on its trigger, unlike the Tooltip and pending-restart
  popover conventions established in the accessibility pass (v0.4.21).
  Escape now closes it and returns focus to the "Copy to channel…"
  button (same as Confirm/Cancel), clicking outside the output's own
  action row closes it too, and the picker row itself is now an
  `aria-label`led `role="group"`. Verified live: opens, Escape closes it,
  and focus lands back on the trigger.

## [0.4.52] - 2026-07-31

### Fixed

- **The streaming log viewer's connection state is now announced to
  screen readers.** Added `role="status"`/`aria-live="polite"` to the
  Connecting…/● Live/Reconnecting…/Connection failed label (added
  v0.4.39), which previously had no ARIA wiring at all. Deliberately not
  applied to the scrolling log buffer itself, which would announce every
  streamed line -- it keeps its existing (silent) default and gained only
  a plain `aria-label` for context.

## [0.4.51] - 2026-07-31

### Fixed

- **Channel drag-and-drop reordering is now keyboard-operable.** The
  `@dnd-kit` sortable list (added v0.4.38) only registered a
  `PointerSensor` -- a keyboard-only user had no way to reorder channels
  at all. Added a `KeyboardSensor` (Tab to a channel's drag handle, Space
  to pick up, arrow keys to move, Space to drop), verified live end to
  end. Also enlarged the drag handle's touch/click target with padding,
  which was previously a bare glyph well under typical hit-target
  guidance.

### Added

- **Test coverage for two previously-implicit safety guarantees.** A
  concurrent config save and options patch on the same instance already
  serialized correctly through the per-instance `KeyedMutex`, but nothing
  proved it -- added a `concurrency.test.ts` case firing both at once and
  checking neither's on-disk state (config, options, pending-restart flag)
  came out corrupted. Also added rate-limit-tier assertions confirming
  `/logs` stays on the global (300/min) tier while the mutating
  `PATCH /options` route is on the tighter (20/min) tier, same as every
  other config-mutating route.

## [0.4.49] - 2026-07-31

### Changed

- **`/logs` and `/logs/stream` now match the audit-logging and
  error-handling conventions every other route already follows.** Both
  read a systemd unit's journal, the same sensitivity class as
  `/instances/:name/secrets`, but neither logged an audit line. Added one
  on a successful one-shot fetch and on opening/closing the SSE stream
  (success and failure). `/logs/stream`'s error path was also
  self-contained by necessity (the reply is hijacked before
  `installErrorHandler` could ever see a thrown error), so a failed
  `journalctl` invocation silently lost its exit code/stderr detail that
  every other route's `CommandError` handling surfaces -- the SSE
  `stream-error` payload now includes them too, and the failure is logged
  server-side the same way `installErrorHandler` logs any other
  `CommandError`.

## [0.4.48] - 2026-07-31

### Fixed

- **Fixed silent secret cross-contamination when an output or mixer was
  duplicated, copied, or removed.** `backend/api/src/secrets.ts` already
  paired channels across an edit by frequency (added for channel
  drag-and-drop) so reordering couldn't misattribute a still-redacted
  Icecast password or rdio-scanner API key -- but outputs within a
  channel/mixer, and mixers themselves, were still paired by raw array
  index. "Duplicate output", "Copy to channel…", and "Remove output" all
  insert/delete at an index, shifting every later output -- so saving
  could silently swap an *unrelated, untouched* output's real secret onto
  the wrong output, or blank it, not just leave the new copy blank as the
  older known issue (v0.4.32) described. Fixed by having the frontend
  stamp each output with its load-time array position (`_matchIndex`,
  `frontend/src/lib/keys.ts`), explicitly marked as "no match" on every
  duplicate/copy so a copy can never inherit a stranger's secret; mixers
  are now matched by their real `name` field instead of position, mirroring
  the channel fix. Backward compatible: a request that omits
  `_matchIndex` entirely still falls back to today's positional pairing.

### Fixed

- **Stats-page channel dropdown now matches the instance view's channel
  order.** `discoverChannels` in `StatsPage.tsx` was re-sorting the channel
  list by ascending frequency, so a channel reorder made in the instance
  editor (which is array-order, saved and serialized to the `.conf` file
  as-is -- see `DeviceEditor.tsx`'s drag-and-drop and the parser's
  `serializeList`) would never be reflected in the stats dropdown even
  after saving and restarting. The stats samples RTLSDR-Airband writes are
  already in the process's channel-definition order, so the fix is to stop
  re-sorting and just preserve first-seen sample order.

## [0.4.46] - 2026-07-30

### Changed

- **Documented why the panel doesn't use the fork's new SIGHUP reload.**
  The jschmall/RTLSDR-Airband fork added a re-exec-based SIGHUP reload in
  some builds, but the panel has no way to know which binary a given
  instance is actually running -- sending SIGHUP (or adding `ExecReload=`)
  on that assumption would kill a vanilla-upstream instance outright, since
  units are `Restart=no`. CLAUDE.md's existing "never assume a signal or
  socket-based reload path exists" architecture constraint now says so
  explicitly, so the reasoning stays discoverable instead of only living in
  this version's PR history. No code changes -- restart-only remains the
  only lifecycle operation the panel performs, for every instance
  regardless of build.

## [0.4.45] - 2026-07-30

### Added

- **New `fixtures/fork-features.conf` fixture and round-trip/validate
  coverage.** The only existing fixture, `151719.conf`, exercised none of
  `rdio_scanner`, `bit_depth`, or `mixers` -- meaning none of the fork-only
  config surface (existing or added over the last several versions) had
  fixture-based round-trip coverage, only inline synthetic TS objects in
  test files. The new synthetic (not from a real deployment), sanitized
  fixture exercises an `rdio_scanner` output block, a `udp_stream` output
  with `bit_depth` and `sample_rate`, a `mixers` block, and the
  `stats_http_address`/`stats_http_port`/`rdio_scanner_queue_depth` globals
  together in one config, with matching round-trip tests in
  `backend/parser` and a `validateConfig` no-errors test in
  `backend/validate`.

## [0.4.44] - 2026-07-30

### Added

- **Structured JSON logging toggle per instance.** Tracks the
  jschmall/RTLSDR-Airband fork's new opt-in `-j` flag (single-line JSON log
  records instead of plain text). Since `-j` is a CLI flag, not a `.conf`
  key, it's tracked in a new panel-only `InstanceOptionsStore` sidecar file
  (mirroring `PendingRestartStore`'s pattern) rather than the domain model —
  the panel never reads back an installed unit file's content, so this had
  to be durable on its own. A new "JSON logging" toggle on the instance edit
  page's Logs section (`PATCH /instances/:name/options`) regenerates and
  reinstalls the unit with `-j` added/removed, marks the instance
  pending-restart, and restarts by default (same as a config save). The log
  viewer parses each line as the fork's JSON record when enabled, falling
  back to plain text otherwise — every instance defaults to off, so nothing
  changes unless explicitly opted into.

## [0.4.43] - 2026-07-30

### Added

- **New fork-only `sample_rate` field on `udp_stream` outputs.** Tracks the
  jschmall/RTLSDR-Airband fork's new configurable udp_stream resampling:
  omitted (or set equal to the device's own sample rate) sends unresampled
  audio at no extra cost; setting it to a different rate resamples before
  sending. Applies to both device/channel-routed and mixer-routed
  `udp_stream` outputs, since it's a field on the shared output type. A new
  `checkUdpStreamSampleRate` validation mirrors the fork's own `> 0` check.
  Optional and omitted from the serialized `.conf` when unset, so
  vanilla-upstream deployments are unaffected.

### Changed

- **`bit_depth`'s doc comment now flags it as fork-only**, matching
  `rdio_scanner`'s existing annotation — it previously read as if it were a
  standard upstream RTLSDR-Airband field, which it isn't.

## [0.4.42] - 2026-07-30

### Changed

- **Hardened rdio_scanner validation to match the fork's own startup
  checks.** The jschmall/RTLSDR-Airband fork now rejects three previously-
  silently-broken rdio_scanner configurations at process startup:
  `timeout_ms <= 0` (0 means libcurl never times out, hanging a worker
  thread indefinitely), `max_retries < 0`, and `rdio_scanner` set on a
  scan-mode device's channel (talkgroup_id/labels are fixed at config time
  and can't track which frequency is currently being scanned — mixer-routed
  rdio_scanner outputs are exempt, since mixers have no scan-mode concept).
  `checkRdioScanner` now catches all three in the panel UI before ever
  writing a config that would fail to start, plus a new bounds check on
  `rdio_scanner_queue_depth`. Purely additive: any config that was already
  valid stays valid.

## [0.4.41] - 2026-07-30

### Added

- **New fork-only global config fields: `rdio_scanner_queue_depth` and
  `stats_http_address`/`stats_http_port`.** Tracks two new features added
  in the jschmall/RTLSDR-Airband fork: `rdio_scanner_queue_depth` caps the
  max pending rdio-scanner uploads before new ones are dropped (defaults to
  64, matching the previous hardcoded constant it replaces); `stats_http_address`
  + `stats_http_port` (must be set together) enable an HTTP endpoint on the
  RTLSDR-Airband process itself serving the current contents of
  `stats_filepath` to any request — a separate mechanism from the panel's own
  stats polling, which still reads `stats_filepath` off local disk regardless.
  A new `checkStatsHttp` validation enforces both-set-together and a valid
  port range. Both fields are optional and omitted from the serialized
  `.conf` when unset, so vanilla-upstream RTLSDR-Airband deployments are
  unaffected.

## [0.4.40] - 2026-07-29

### Changed

- **Moved the Logs section above the device list.** It now renders between
  the global settings grid and "Devices" (previously it sat below the
  whole config editor, after Mixers). `ConfigEditor` gained an
  `afterGlobalSettings` slot so it stays purely about rendering the
  config model, without needing to know about the log viewer itself.

## [0.4.39] - 2026-07-29

### Changed

- **Log viewer now streams live instead of manual-refresh-only.** The
  "Logs" section on an instance's edit page now tails `journalctl -u
  <unit> -f` over Server-Sent Events, appending new lines as they're
  written instead of requiring a click to refresh. Backed by a new
  `GET /instances/:name/logs/stream` endpoint; the existing one-shot
  `GET /instances/:name/logs` is unchanged for anything still using it
  directly. The panel auto-scrolls to the newest line unless you've
  scrolled up to read history, and caps the in-browser buffer at 500
  lines. If you run this behind nginx or a similar reverse proxy, see
  the new "Running behind a reverse proxy" section in the README —
  proxy response buffering needs to be disabled for the stream to
  actually arrive live rather than in delayed bursts.

## [0.4.38] - 2026-07-29

### Added

- **Drag-and-drop channel reordering.** Channels within a device can now be
  dragged into a new order via a grip handle, which rewrites the order
  channels appear in the written `.conf` file (FFT bin assignment is purely
  a function of frequency/centerfreq/sample_rate, so reordering never
  requires bin recomputation). Outputs are not draggable, only channels.
  Fixed a related bug this surfaced: secret restoration on save
  (`restoreSecrets`) paired channels against the previous on-disk config by
  raw array index, so reordering channels before saving could splice an
  icecast password or rdio-scanner API key onto the wrong channel. Channels
  are now matched by frequency first, falling back to positional pairing
  only when a frequency isn't uniquely resolvable.
- **Per-instance journal log viewer.** A new "Logs" section on the instance
  edit page fetches the unit's recent `journalctl` output (via a new
  `GET /instances/:name/logs` endpoint, reusing the existing sudo-scoped
  systemd adapter) so you can confirm a device/channel loaded correctly
  after a restart. Fetches once when first expanded plus a manual Refresh
  button — no background polling.

## [0.4.37] - 2026-07-28

### Fixed

- **Validation banner leaked warnings/errors across instances.** Save,
  restart, and "Check config" results were kept in page-level state that
  was never reset or scoped to the instance that produced it, and the
  instance edit page doesn't remount when you switch instances (React
  Router reuses it, only the `:name` param changes). Save/restart instance
  A, get a warning, then navigate to instance B, and the banner kept
  showing A's warnings — mislabeled using B's freshly-loaded config, or
  overwritten by whatever B's own last check happened to be. Warnings,
  errors, and the saved-message banner now reset whenever the edited
  instance changes, and an in-flight save/check request whose instance no
  longer matches the page being shown is dropped instead of applied.

## [0.4.36] - 2026-07-28

### Added

- **Dedicated "Mixer stats" section on the stats page.** Mixer-labeled
  counters (`output_overrun_count{mixer=...}`, `input_overrun_count`) used
  to render alongside device counters as one `StatTile` per sample — fine
  for one or two mixers, but a mixer with a dozen inputs (a real config had
  11) buried the rest of the page in tiles. These now get their own section
  below the signal/squelch chart: one row per mixer, collapsed by default to
  a one-line summary (output overrun count, and how many of its inputs are
  currently dropping), expanding to a compact table of every feeding
  channel's overrun count with non-zero values highlighted.

## [0.4.35] - 2026-07-28

### Changed

- **Versioning convention tightened: every commit bumps the version.**
  Previously a version bump was a judgment call ("does this change deserve
  one?"), which is what let git tags silently drift behind package.json on
  two separate occasions (v0.4.24-27, then again v0.4.30-33 — both caught
  late and backfilled). From now on every commit bumps package.json in
  lockstep across the root and all workspaces, adds a CHANGELOG entry, and
  gets a pushed `vX.Y.Z` tag — no exceptions, no judgment call. Documented
  in CLAUDE.md's Conventions section.

## [0.4.34] - 2026-07-28

### Changed

- **Stats page resolves mixer input indices to channel names.** RTLSDR-Airband's
  stats file identifies mixers and mixer inputs by bare position (`mixer="0"`,
  `input="1"`), not name — so an instance with several channels feeding one
  mixer showed a pile of identically-titled "Input Overrun" tiles,
  differentiated only by raw index. The stats page now replays the same
  numbering RTLSDR-Airband itself uses (`config.cpp`'s
  `parse_mixers`/`mixer_connect_input`, skipping disabled devices/channels/
  outputs/mixers) against the instance's own config to resolve each tile's
  sublabel to the actual mixer name and feeding channel (e.g. "bcfy_1 —
  151.1900 MHz — CDF - Tac 4"), falling back to the raw indices if the config
  and running stats fall out of sync.

## [0.4.33] - 2026-07-28

### Added

- **`bit_depth` option for UDP stream outputs.** Matches the new
  `bit_depth` config field added upstream in this project's
  RTLSDR-Airband fork (32/16/8, defaulting to 32/float when unset). The
  UDP output editor now has a "Bit depth (optional)" dropdown alongside
  destination address/port and continuous, and the value round-trips
  through parsing, the API's JSON shape validation, and serialization
  back to the `.conf` file. An out-of-range value (anything other than
  32, 16, or 8) is rejected the same way an invalid Icecast `tls` value
  already is.

## [0.4.32] - 2026-07-28

### Added

- **"Copy to channel…" action on every output.** Re-entering the same
  Icecast/pulse/etc. settings by hand on every channel that needs them was
  the only option before. Each output editor (on a regular channel, a
  scan-mode channel, or a mixer) now has a "Copy to channel…" button that
  expands an inline picker listing every other channel on the instance
  (across all devices, including scan-mode channels) and appends a copy of
  the output's settings onto whichever one is selected. It only ever
  appends -- it never replaces an existing output -- mirroring how
  "Duplicate output" already behaves, just targeting a different channel
  instead of the same one.

### Known issue (pre-existing, not introduced by this release)

- Copying (or duplicating) an output whose Icecast password or
  rdio-scanner API key is still showing the redacted placeholder --
  i.e. hasn't been revealed via "Show" in this editing session -- saves
  the new copy with that field blanked out instead of the real secret.
  The backend's redaction-restore logic (`backend/api/src/secrets.ts`)
  matches redacted fields back to their real values positionally
  (device/channel/output index against the on-disk config), so any
  action that inserts an output at a new index -- "Duplicate output" has
  always had this same gap -- has nothing at that position to restore
  from. Tracked as a follow-up; fixing it properly means changing how
  secrets are matched back on save, not something to bundle into this
  change.

## [0.4.31] - 2026-07-28

### Changed

- **journalctl no longer gets a JSON line for every HTTP request.** The
  panel's own service logged via Fastify's default logger
  (`logger: true`), which emits an "incoming request"/"request completed"
  line per request -- at the frontend's 20-second polling cadence for the
  instance list and stats pages, this drowned the journal in noise with no
  way to turn it down. Request-level access logging is now off by default
  (`logController` with `disableRequestLogging`); the existing audit log
  (one line per mutating action), and warning/error logging, are
  unchanged. A new `RTL_PANEL_LOG_LEVEL` env var / `--log-level` flag
  (default `info`) controls the pino log level for further tuning. The
  example systemd unit now also sets `SyslogIdentifier=rtl-airband-panel`
  so the panel's journal entries are tagged distinctly from the generic
  `node` identifier, enabling `journalctl -t rtl-airband-panel`. No file
  logging under `/var/log` was added -- journald already owns rotation,
  and a new file would need its own logrotate config and permissions
  story for no real benefit over the level/identifier changes above.

## [0.4.30] - 2026-07-28

### Fixed

- **Saving a config with a mixer that nothing routes into is now rejected.**
  RTLSDR-Airband's mixer thread has nothing to write to a mixer with zero
  inbound channel outputs, and exits at startup -- but the validator only
  ever checked the *forward* direction (a channel output naming a mixer that
  must exist), never the reverse. A new `checkMixerUnused` check errors on
  any non-disabled mixer with no channel output routed into it, mirroring
  `checkMixerReferences` from the other side of the same edge. Disabled
  mixers are exempt, and a mixer whose own outputs are all disabled is left
  to the existing `checkDisableCascade` error rather than being flagged
  twice for the same root cause.

### Added

- **"Check config" button on the instance edit page.** The
  `POST /instances/:name/validate` endpoint already existed and ran the
  same validation a save would, without writing anything, but nothing in
  the UI called it. A new button next to Save / Save-and-restart lets you
  catch validation errors (including the new mixer-unused check above)
  before committing to a save that restarts the unit and interrupts live
  audio.

## [0.4.29] - 2026-07-27

### Fixed

- **Mixer definitions were written in a syntax RTLSDR-Airband can't parse.**
  The panel serialized top-level mixers as a `mixers: ( { name = "..."; ... } )`
  list, mirroring devices/channels/outputs, but RTLSDR-Airband actually
  expects `mixers` to be a *group* keyed by mixer name (`mixers: { mixer1:
  { ... } };`) with no `name` field inside -- so any mixer created or edited
  through the GUI produced a config that failed to load. The parser now
  reads and writes mixers in that group-keyed form; the JSON domain model
  (`Mixer.name`) is unchanged, only the .conf text shape. Verified against
  the `mixers.conf` and `big_mixer.conf` example configs from the upstream
  RTLSDR-Airband repo. Along the way, the parser was also tightened to
  accept `,` as a group-setting separator (not just `;`), since those same
  upstream example files use commas between sibling mixer definitions and
  libconfig accepts both.

## [0.4.28] - 2026-07-27

### Changed

- **Global search now matches frequency, modulation, and device identifiers,
  not just instance name and channel labels.** `GET /instances` replaces
  `channelLabels` with `searchFields` (channel labels, each channel's
  frequency formatted in MHz, modulation, and each device's `type`/`serial`),
  and the sidebar search filters against all of it -- e.g. typing `146.94`,
  `nfm`, or `rtlsdr` now surfaces the right instance, not just a label or
  name match. The "Matches: ..." line under a matched row is deduplicated,
  since a frequency or modulation (unlike most labels) can otherwise repeat
  once per matching channel on the same instance.

## [0.4.27] - 2026-07-27

### Fixed

- **Global search bar is now system-wide.** It previously matched only the
  instance name; typing a channel label (e.g. `CHP`, `CDF`) found nothing
  unless it happened to also be in the instance name. `GET /instances` now
  includes each instance's `channelLabels` (collected from both
  multichannel `label` and scan-mode `labels[]` fields), and the sidebar
  filter matches against name OR any channel label. When a match comes
  from a label rather than the name, the sidebar row shows which label(s)
  matched (`Matches channel: ...`) so it's clear why an instance with an
  unrelated name showed up -- e.g. a talkgroup like CHP or CDF split
  across several site instances.

## [0.4.26] - 2026-07-27

### Added

- **Screenshots** in the README: instance editor overview, a channel/output
  editor, and the stats page's signal-history chart. All three use the
  repo's existing sanitized test fixture (`fixtures/151719.conf`) as
  placeholder data, not a real deployment.

## [0.4.25] - 2026-07-27

General README polish pass.

### Changed

- **Testing section** was missing the `frontend` workspace's test command
  (added in Section I, v0.4.23) -- now lists all four, matching
  CONTRIBUTING.md.
- **`backend/validate`'s row** in the "How it's built" table only described
  3 of its 15 checks (frequency-in-window, FFT bin collisions, CTCSS) --
  now also mentions filter cutoff ordering, per-output-type constraints,
  and the standing `post_write_script` security warning.
- Added **CI and license badges** under the title, and **Contributing**/
  **License** sections at the bottom linking to `CONTRIBUTING.md` and
  `LICENSE` -- both existed since Section I but weren't referenced
  anywhere in the README.
- Minor wording fix in the Node 20 upgrade note.

## [0.4.24] - 2026-07-27

Section J from the project to-do list (GitHub issue #1): fixes and UX
requests from a user testing pass against the running v0.4.23 build.

### Fixed

- **False-positive `post_write_script` validation warning**: `checkPostWriteScript`
  flagged the field whenever it was present, but the parser passes an
  empty-string literal (`post_write_script = "";`) through as `""` rather
  than `undefined`, so a field that was present-but-empty in a real `.conf`
  still triggered the "runs an arbitrary command" warning even though no
  script would run. The check now treats an empty string as absent.
- **`file` output section layout**: checkboxes were interleaved between text
  fields (an odd number of checkboxes in a 2-column grid put one next to a
  text field), making the section look scattered compared to every other
  output type. `OutputEditor`'s shared field-rendering was split into a
  text-fields half and a checkbox-fields half so `FileFields` can group all
  of its checkboxes together, directly above the "Upload to rdio-scanner"
  checkbox.

### Added

- **Clickable pending-restart list**: each instance name in the
  pending-restart popover now links to that instance's edit page (still
  respecting the app's unsaved-changes guard), instead of being read-only
  text.
- **Dismiss control for instance-page warnings**: the warnings block in
  `ValidationBanner` now has a "Dismiss" action. Errors stay
  non-dismissible, since they mean the save was blocked. Dismissal is
  session-local to the current page load and is cleared again by the next
  save that still reports warnings -- a security-relevant warning like
  `post_write_script` can't be permanently silenced by dismissing it once.
- **Cross-instance search**: a search box in the top-right of the header
  filters the sidebar's instance list by name, with the pending-restart
  indicator moved to sit to its left.
- **Channel label in the header**: when a channel has a label set, it now
  shows next to the frequency in the channel's collapsed header. If the
  combined text is too wide for the header, it truncates with an ellipsis
  and becomes horizontally scrollable on hover instead of just clipping.

## [0.4.23] - 2026-07-26

Ninth and final batch from the full-system design review: docs & project
hygiene (Section I).

### Added

- **LICENSE** (GPLv2) and a matching `"license"` field in all 5
  `package.json` files. The panel doesn't embed or link against
  RTLSDR-Airband's own GPLv2 code, so this wasn't a legal requirement,
  but it's the license the project's author chose.
- **CONTRIBUTING.md**: setup, architecture constraints, testing/versioning
  expectations, and how to submit a change, distilled from CLAUDE.md into
  something meant for a human contributor rather than an agent.
- **Minimal CI** (`.github/workflows/ci.yml`): build + full test suite
  (all 4 packages, now including frontend) on every push/PR against
  `master`.
- **Frontend test suite**: Vitest + React Testing Library + jsdom
  (`frontend/test/`, mirroring the `frontend/src/` structure it covers).
  Starting coverage: `OutputEditor`/`DeviceEditor`'s type/mode
  value-memory caches, including a regression test for the v0.4.19
  remount bug (switching type used to tear down and remount the editor,
  silently resetting the Collapsible's open state and wiping the very
  cache under test).
- **README**: documented log rotation (journald owns it under the
  documented systemd unit; nothing rotates it if you run the panel
  directly/backgrounded instead) and stats-DB backup guidance (it's a
  regenerable rolling window, not authoritative state -- back it up if
  you want longer-lived history than your retention setting keeps).

### Fixed

- README's "Current scope" section still said scan-mode devices, the
  top-level `mixers:` list, and several per-channel options weren't
  modeled yet -- all of that shipped 12+ versions ago. Rewritten to
  describe what's actually covered today.

### Deferred

- Self-update/"you're behind" notice, broader fixture coverage beyond
  the one real sanitized `.conf`, and a real end-to-end test against
  actual systemd remain out of scope for this pass, per this item's own
  "lower priority" framing.

This closes out every section opened by the full-system design review
(issue #1) -- Sections A through I are all shipped as of this version.

## [0.4.22] - 2026-07-26

Eighth batch from the full-system design review: responsive / loading
states / code quality (Section H).

### Added

- **Retry after a failed fetch, instead of a dead end.** The instance
  edit page and the stats page both used to permanently replace their
  entire UI with a bare error line on a failed load, with no way back
  except navigating away and back. Both now show a Retry button (except
  where retrying can't help -- see below) plus a link back to the
  instance list.
- The instance edit page now distinguishes "this instance doesn't exist"
  (404 -- deleted or renamed elsewhere; no Retry button, since retrying
  the same request can't fix that) from every other failure (network
  error, 500, ...), which does get a Retry button.
- The stats page's background polling (added in Section F) could fail
  transiently -- e.g. a momentary network blip -- and, sharing the same
  error state as the page's initial load, this used to tear down the
  *entire* page, hiding the instance selector along with everything
  else, on every such blip. It now shows a small non-blocking warning
  banner above the still-usable page instead, and clears itself on the
  next successful poll (every 20s). Also fixed `loadHistory` having no
  error handling at all -- a failed history fetch was an unhandled
  promise rejection with no user-visible effect beyond a stale chart.

### Changed

- Deduplicated `OutputEditor`'s `file`/`rawfile` field sets, which were
  ~30 lines of near-identical JSX apart from `min_rx_seconds`,
  `post_write_script`, and the rdio-scanner block (only `file` has
  those) -- extracted into a shared `FileLikeFields` generic component
  used by both.

### Deferred

- Real mobile/responsive layout remains out of scope for this pass, per
  the design review's own "large, lower priority" framing -- the app is
  effectively desktop-only today (fixed sidebar, dense multi-column
  editor grids with no responsive variants).

## [0.4.21] - 2026-07-26

Seventh batch from the full-system design review: accessibility
(Section G).

### Added

- `Collapsible` (used for nearly every device/channel/output/mixer)
  gained `aria-controls`, alongside the `aria-expanded` it already had.
- Every text/number/select input now has a visible focus ring, not just
  a subtle border-color change (which was the only indicator once
  `focus:outline-none` had removed the browser default).
- New `Tooltip` component replaces bare `title=` attributes throughout
  the app (field labels, checkbox labels, stat tiles, chart titles):
  shows on keyboard focus as well as mouse hover, is dismissible with
  Escape, and associates its text via `aria-describedby` + `role="tooltip"`
  so it's actually announced by a screen reader instead of silently
  skipped, the way a native `title` usually is.
- The pending-restart popover now sets `aria-haspopup`/`aria-expanded`
  on its trigger and `role="dialog"` on the panel, closes on Escape, and
  returns focus to the trigger when it does (previously: click-outside
  only, and closing lost your keyboard focus position entirely).

### Changed

- Raised low-contrast helper text to meet WCAG AA (4.5:1): field/checkbox
  labels (`text-slate-400` → `text-slate-300`, needed since some of those
  labels sit on the lighter `bg-slate-700` output-card background, where
  `slate-400` only reached ~4.0:1) and a handful of `text-slate-500`
  instances (stat tile sublabels, the channel-list filter count, the
  empty-chart message) bumped to `text-slate-400`.

## [0.4.20] - 2026-07-26

Sixth batch from the full-system design review: real-time feedback
(Section F).

### Fixed

- **Stats history no longer gets orphaned when a channel's label is
  added, changed, or removed.** RTLSDR-Airband's own Prometheus output
  only includes `label` once a channel has one set (`print_channel_metric`
  in output.cpp) -- its metric labels are just `freq` and, optionally,
  `label`. Editing a channel's label therefore changes its exact label
  set even though it's the same channel, and the stats store previously
  keyed history by that exact set, silently orphaning the old series.
  `StatsStore` now recognizes this as a continuation and carries the old
  series' history forward, but only when there's exactly one same-
  frequency series not reporting in the same poll batch -- more than one
  candidate means two channels share that frequency (RTLSDR-Airband
  doesn't put CTCSS or anything else in the metric labels to tell them
  apart), and guessing which one changed risks silently merging two
  different channels' history, so that case is deliberately left alone.
  Frequency changes are not tracked this way either, for the same reason:
  frequency is this fix's matching key, not a stable identity on its own.

### Added

- Instance list (sidebar dots, header pending-restart count) and each
  instance's health badge now poll in the background every 20s, matching
  the stats page's existing cadence, instead of only refreshing on
  in-app navigation.
- The stats history chart now refreshes on that same interval as the
  stat tiles above it, instead of only reloading when the selected
  instance/channel/time-range changed. (Found and fixed a real infinite-
  loop bug while wiring this up -- see below.)
- Restarting an instance (from the sidebar, or Save-and-restart on the
  edit page) now keeps polling health for a few seconds after the
  restart command returns, so the health badge shows the real
  activating -> active/failed transition instead of freezing on
  whatever snapshot the initial request happened to catch. The sidebar's
  Restart button also now reads "Restarting…" for the duration.

### Fixed (found while implementing the above)

- The stats chart's refresh effect closed over `selectedChannel`, a
  fresh object every time the stat tiles' data reloaded (even when it
  was still "the same" channel) -- making that effect depend on it
  directly, as the chart-refresh work above initially did, tore down and
  recreated the polling interval on every single tick, which re-fired
  the tile fetch, which changed `selectedChannel` again, in a tight loop
  (~130 requests/sec in local testing). Fixed by keeping the interval's
  own lifecycle keyed only on the selected instance, and reaching the
  current history-loader through a ref instead of a dependency.

## [0.4.19] - 2026-07-26

Two fixes from prod testing of v0.4.18's Section E changes.

### Added

- **Reveal-real-secret on "Show".** Clicking "Show" on the Icecast password
  or rdio-scanner API key now fetches and loads the *real* value from a new
  `GET /instances/:name/secrets` endpoint, instead of just toggling the
  input type on the server's fixed-length redaction placeholder (which
  made the masked view always show exactly 8 dots regardless of the real
  secret's length, and "revealed" view show the literal placeholder
  string). The new endpoint is deliberately separate from the main GET
  (which still always redacts) and only ever called on an explicit click;
  it's audit-logged like the other config-mutating actions. If the field
  hasn't been revealed, Show/Hide is unaffected and stays a plain,
  no-fetch toggle.

### Changed

- The channel search/filter box (added in v0.4.18) now always shows,
  instead of only once a device passed 5 channels.

### Fixed

- **Output type-switch remount bug**, found while testing the above:
  switching an output's type to one not yet visited this session called a
  `default*Output()` constructor, which mints a fresh identity key. That
  changed the key React sees for that list slot, so it tore the
  `OutputEditor` down and remounted it -- silently resetting the
  Collapsible's open state and, more importantly, wiping the very
  `lastByType` "remember values per type" cache this component depends on
  (the fix shipped several versions ago for the original data-loss
  report). Fixed by carrying the slot's existing identity key over onto
  the replacement value (`withSameUiKey` in `lib/keys.ts`) so a type
  switch never changes which list item React thinks it's looking at.

## [0.4.18] - 2026-07-26

Fifth batch from the full-system design review: frontend UX / creature
comforts (Section E).

### Added

- **Unsaved-changes warning.** Editing a config now sets a shared dirty
  flag; navigating away via the sidebar, header logo, or the "View stats"
  link asks for confirmation before discarding edits, and closing/
  refreshing the tab triggers the browser's own native prompt. Doesn't
  cover browser back/forward, which would need a bigger react-router
  data-router migration.
- **Duplicate/clone buttons** for devices, channels, outputs, and mixers.
  Mixer duplication blanks the copy's name (mixer names are referenced by
  exact match from channel outputs, so a raw clone would create an
  ambiguous duplicate).
- **Password show/hide toggle** for the Icecast password and rdio-scanner
  API key fields.
- **Ctrl/Cmd+S** saves without restarting (the less disruptive of the two
  actions). Save-and-restart stays a deliberate button click, since it
  interrupts live audio and already has its own confirm dialog.
- **Validation errors/warnings now show a human-readable path** (e.g.
  "Device 1 (rtlsdr, 151.780 MHz) → Channel 151.1750 MHz → Output 1
  (file) → post_write_script" instead of the raw JSON path) and are
  clickable: clicking one auto-expands exactly the Device/Channel/Output
  section it points at (leaving sibling sections collapsed) and scrolls
  it into view.
- **Channel search/filter.** Devices with more than 5 channels get a
  filter box (matches frequency or label) above the channel list, with a
  "Showing N of M channels" indicator. Filtering never renumbers edits —
  each rendered channel keeps its real index into the device's channel
  array. Clicking a validation-error jump-to-field link clears an active
  filter if it would otherwise hide the target channel.

### Fixed

- **Index-key bug**: device/mixer/channel/output lists were keyed by
  array index (`key={i}`). Deleting a middle item could make the next
  item inherit the previous one's `Collapsible` open/closed state and
  its type-dropdown remembered-value cache (from the last two versions'
  data-loss fixes), since both are scoped by position, not identity.
  Fixed with a symbol-keyed synthetic UI id (`lib/keys.ts`) assigned once
  per item on load and preserved through object-spread edits.

## [0.4.17] - 2026-07-26

### Fixed

- **Two real race conditions found and fixed while adding concurrency
  tests.** Both were genuine check-then-act windows, not just missing
  coverage:
  - `ConfigStore.write()` and `PendingRestartStore.persist()` generated
    temp filenames from `pid + Date.now()` only — two overlapping writes
    to the *same* instance within the same millisecond could generate the
    identical temp filename, so the loser's rename-into-place threw ENOENT
    after the winner's rename already consumed it. Now includes a
    `randomUUID()` component, making a collision impossible regardless of
    timing.
  - `createInstance` and `updateConfig`'s `ifMatch` check both read
    current state, then acted on it, with an await in between — two
    genuinely concurrent requests (not just close-in-sequence ones) could
    both pass the check before either wrote, so two overlapping creates
    for the same name could both succeed, and two overlapping saves
    against the same starting version could both go through instead of
    the second one getting `ConfigConflictError` as designed. Fixed with a
    new `KeyedMutex` that serializes create/update/restart/rename/delete
    per instance name (this app is a single process managing one systemd
    unit per instance, so an in-process mutex is a complete fix, not a
    partial one) — operations on different instances still run fully
    concurrently.

### Added

- Comprehensive unit tests for `instance-name.ts` (the path-traversal/
  shell-injection safety boundary: length limits, reserved names, path
  separators, shell metacharacters, unicode, null bytes) and
  `unit-template.ts`.
- A regression test that round-trips the real fixture, plus a hand-built
  config covering icecast/rdio_scanner/mixers/scan-mode, through
  `parseRtlAirbandConfigBody` and confirms nothing is dropped or altered —
  guards against `config-shape.ts` (the HTTP body validator) silently
  drifting from `mapper.ts`/`domain.ts` as fields get added, without the
  risk of unifying the two into one schema-driven implementation.
- `gracefulShutdown` extracted from `index.ts` into its own tested
  function, directly proving the exact ordering the earlier shutdown-race
  fix depends on (poller fully stopped before the stats DB closes).

### Note

A shared saga/rollback helper for `InstanceService` (`createInstance`/
`renameInstance`'s hand-rolled rollback logic) was considered and
deliberately skipped — the bug that originally motivated it (their
rollback thoroughness had diverged) is already fixed, and the current
code is simple, direct, and now covered by real concurrency tests; a
generic abstraction for two call sites isn't justified by anything
currently broken.

## [0.4.16] - 2026-07-26

### Changed

- **rdio-scanner output defaults**: port now defaults to 3000 (was 443) and
  "Use TLS" now defaults unchecked (was checked), matching a typical
  rdio-scanner server's actual defaults. Only affects the initial values
  shown when enabling "Upload to rdio-scanner" on a new output — doesn't
  touch any already-saved config.

## [0.4.15] - 2026-07-26

### Added

- **Real readiness check on `GET /health`.** Previously a static `{status:
  "ok"}` regardless of anything; now actually checks the instances
  directory is readable and the stats DB handle is usable, returning 503
  with the failing check named if not. Doesn't probe systemd/sudo — no
  unit-agnostic way to check that, and doing so on every health check
  (which a monitor might hit every few seconds) would mean shelling out to
  sudo that often for no benefit.
- **Structured audit log + request correlation.** Every config-mutating
  action (create/update/rename/delete/restart, individual or bulk) now
  logs one greppable line tagged `audit: true`, success or failure. Every
  response also carries an `x-request-id` header matching Fastify's own
  per-request log tag, so a reported problem can be traced to the exact
  action and log lines that caused it — there's still no per-user
  identity (no auth layer yet), but "what changed and when" is answerable.
- **Per-instance stats-poll health via the API.** `GET
  /instances/:name/stats/poll-status` surfaces a silently-broken poll
  pipeline for one instance among many — previously visible only in
  server logs.
- **Config backups before every overwrite.** Up to 10 prior versions of
  each instance's `.conf` are kept (in `<instancesDir>/.backups/<name>/`,
  never mistaken for an instance itself), pruned automatically. A save
  that's valid but wrong (bad frequency, wrong Icecast target, ...)
  previously had no way back except retyping it from memory.
- **Dry-run validation.** `POST /instances/:name/validate` runs the same
  checks `updateConfig` would, without writing anything or touching
  systemd — lets a client check "would this save?" before committing to a
  Save-and-restart, which interrupts live audio.
- **Bulk restart.** `POST /instances/restart-pending` restarts every
  instance currently marked pending-restart in one call, reporting each
  instance's outcome independently, instead of one request per instance.
- **Import/export of the whole instance set.** `GET /instances/export` /
  `POST /instances/import`, for migrating hosts or backing up before a
  risky change. Export is deliberately unredacted (a backup missing its
  Icecast passwords/rdio-scanner API keys isn't a usable backup); import
  skips (never overwrites) any name that already exists.
- **`/metrics` Prometheus endpoint**, at the root (the path every
  Prometheus-compatible scraper defaults to) rather than under `/api`,
  covering every managed instance's latest stats in one scrape, tagged by
  an `instance` label. This panel already parses Prometheus format from
  RTLSDR-Airband; it didn't expose any itself until now.
- `export`, `import`, and `restart-pending` are now reserved instance
  names (alongside the existing safe-slug check), so an instance can never
  be shadowed by — or shadow — one of these new static routes.

### Note

Stats retention downsampling and remote-host support were considered and
deliberately deferred (low priority / the systemd adapter interface is
already clean enough to add later without disruption) rather than
implemented in this pass.

## [0.4.14] - 2026-07-26

### Added

- **Optimistic concurrency control on config saves.** `GET /instances/:name`
  now returns an `ETag` header identifying the exact on-disk content; `PUT`
  accepts a matching `If-Match` header and rejects with 409 (new
  `ConfigConflictError`) if the config changed on disk since it was fetched
  — two browser tabs, or two people, editing the same instance no longer
  silently last-write-wins. The frontend now sends this automatically and
  shows a clear message (with the user's unsaved edits still in the form)
  when a save is rejected this way. Omitting `If-Match` skips the check
  entirely, so any existing API client that doesn't send it keeps the old
  behavior.
- **Stats file reads are now bounded.** `stats_filepath` is fully
  operator/API-controlled with no restriction on what it points at; the
  poller now refuses anything over 5MB (a real snapshot is a few KB) and
  times out a read after 5s, so one instance's bad or malicious
  `stats_filepath` can no longer stall or balloon memory for the whole poll
  cycle.

### Fixed

- **A failed restart no longer leaves an instance silently reported as
  in-sync.** `updateConfig` now marks the instance pending-restart as soon
  as the file is written, before attempting the restart — previously a
  restart failure skipped that bookkeeping entirely, so the file and the
  running process could silently diverge with the UI still showing "no
  pending changes."
- **A failed systemd/sudo call now surfaces as a 502 with exit code and
  stderr**, not a generic 500 — this is a routine operational occurrence
  (unit busy, device unplugged, permission denied), not a server bug.
- **`createInstance` now fully rolls back an already-installed unit file**
  if a later step (daemon-reload/enable/start) fails, instead of leaving an
  orphaned unit file referencing a just-deleted `.conf` — mirrors
  `renameInstance`'s more careful rollback, which didn't have this gap.
- **Fixed a shutdown race** between the stats poller and closing the stats
  DB: `poller.stop()` now waits for any in-flight poll to finish, and a
  `prune()` failure is caught instead of becoming an unhandled rejection.
- **Comma-list numeric fields (e.g. scan-mode frequencies) no longer let a
  typo silently save as `NaN`** — unparseable entries are dropped instead of
  passed through.

## [0.4.13] - 2026-07-26

### Added

- **Secrets no longer returned in plaintext by the API.** `GET /instances/:name`
  previously returned Icecast passwords and rdio-scanner API keys verbatim —
  now redacted to a sentinel value. Editing and saving a config that still
  has the sentinel (i.e. the user never touched that field) transparently
  restores the real on-disk value before writing, so normal edit-and-save
  workflows are unaffected; anything the user actually types through
  unchanged. This is defense-in-depth against incidental exposure (browser
  history, dev-tools network tabs, server logs) — it's not a substitute for
  real authentication, which this project still doesn't have.
- **`post_write_script` now surfaces a standing validation warning.** It's a
  legitimate documented RTLSDR-Airband feature, so this doesn't block
  save/restart — but it runs an arbitrary command after every file write,
  which combined with no auth layer is worth a persistent reminder rather
  than silence.
- **Rate-limiting and security headers on the API.** `@fastify/rate-limit`
  (300 req/min global default, 20 req/min on the config-write/restart/
  create/rename/delete routes specifically) and `@fastify/helmet` (default
  security headers) are now registered. No CORS plugin was added — this
  app is same-origin in both its deployment modes (single-process serving,
  or Vite's dev proxy), so the browser's default same-origin policy is
  already the correct posture; a permissive CORS policy would weaken it
  without a real need.

### Fixed

- Bumped `@fastify/static` to 10.1.2, resolving two high-severity advisories
  (auth bypass / path traversal via non-canonical URL paths) it shipped
  with. The remaining `npm audit` findings (a moderate react-router issue,
  and two transitive build-tooling deps) are left for a dedicated
  dependency-hygiene pass rather than bundled into a security-focused
  commit.

### Note

Two related, larger items were deliberately **not** attempted here and are
tracked in the backlog instead, since they're architectural decisions that
need direction rather than something to guess at: adding a real
authentication/authorization layer, and replacing the `sudo systemctl`
adapter with a least-privilege helper daemon or polkit rule (the sudoers
`tee` step can't restrict file *content*, only the destination path).

## [0.4.12] - 2026-07-26

### Added

- **Device Type/Mode switching no longer discards unsaved values.**
  Extends v0.4.11's per-output-type session cache to the two other
  destructive dropdowns in the editor:
  - **Type** (rtlsdr/mirisdr/soapysdr): switching away used to
    immediately drop type-specific fields (serial/index/buffers,
    device_string/channel/antenna) that don't apply to the new type —
    correct once you actually commit to that type, but previously
    permanent even if you switched right back. `DeviceEditor` now
    restores those fields from a cached snapshot when returning to a
    previously-visited type.
  - **Mode** (multichannel/scan): switching used to replace the whole
    `channels` array (and drop `centerfreq`) with that mode's defaults.
    Now restores the previous `channels`/`centerfreq` when switching
    back to a previously-visited mode.

  Both caches are session-local (component refs, not part of the saved
  config) and scoped per device — same model as the output-type cache,
  and independent of it, so switching Type doesn't disturb Mode/channels
  or vice versa.

## [0.4.11] - 2026-07-26

### Added

- **Output type switching no longer discards unsaved field values.**
  Changing an output's type dropdown used to reset it to that type's
  blank defaults, so switching from `pulse` to `file` and back to
  `pulse` lost whatever had been typed into the pulse fields. `OutputEditor`
  now remembers the last-edited values for every output type visited
  during the current editing session (in a component-local ref, not
  part of the saved config) and restores them when the type is switched
  back, instead of re-creating defaults. Purely a browser-session
  convenience — nothing here is written to the .conf, and it doesn't
  survive a page reload.

## [0.4.10] - 2026-07-26

### Fixed

- **Top-level checkboxes in a 2x2 grid, not a single column.** The
  bottom-right cell from v0.4.9 stacked all four checkboxes vertically,
  which made that cell (and the whole top-level section) taller than it
  needed to be. Switched it to a 2x2 grid, shrinking the section back
  down to two rows with no wasted space.

## [0.4.9] - 2026-07-26

### Fixed

- **Top-level config checkbox grouping.** v0.4.8 grouped the four
  top-level checkboxes into their own column, but that column sat
  entirely below the 5-field text column rather than beside it, since
  the fields and checkboxes were two separate stacks in a 2-column grid
  instead of one shared grid. Flattened them into a single `grid-cols-2`
  so the fields fill left-to-right/top-to-bottom (Stats, FFT / PID,
  Shout / Tau, checkboxes), landing the checkbox group in the
  bottom-right cell next to Tau as intended.

## [0.4.8] - 2026-07-26

### Added

- **Squelch threshold / SNR threshold mutual-exclusion check.** Upstream
  RTLSDR-Airband only warns when both `squelch_threshold` and
  `squelch_snr_threshold` are set on the same channel and silently picks
  one; the panel now fails validation instead, since a saved config that
  leaves it ambiguous which threshold governs squelch is never what was
  intended. Both fields' tooltips now call out the conflict.

### Changed

- **Config editor layout cleanup**, based on prod feedback after v0.4.7:
  - The four top-level checkboxes (multiple demod/output threads,
    localtime, log scan activity) are now grouped together to the right
    of the global fields column instead of interleaved into the same
    2-column grid, so they read as one cluster next to Tau.
  - Trimmed several field labels down to just their essential
    "(optional...)" qualifier, moving the trimmed detail into the
    existing tooltip: channel/scan-channel Tau no longer repeats
    "falls back to device/global" in the label, and channel Squelch
    threshold no longer repeats the SNR mutual-exclusion note (both now
    live only in the tooltip).
  - Dropped the redundant "Hz" from Highpass/Lowpass labels (channel,
    scan-channel, and mixer) — the unit is still documented in each
    field's tooltip.
  - The output "Output type" `<select>` no longer stretches across the
    full panel width; it's now sized like the text fields in the same
    section.

## [0.4.7] - 2026-07-26

### Fixed

- **Reverted most of the v0.4.6 grid-alignment fix.** The reserved
  two-line label area on every `Field` and the `alignWithField` spacer
  on `BoolField` produced a much bigger visual regression than the
  misalignment they fixed — every label/input pair now read as
  double-spaced throughout the config editor. Reverted `Field.tsx`,
  `BoolField`, and all `alignWithField` call sites back to their
  pre-0.4.6 form, and reverted the shortened "Squelch threshold, dBFS"
  label back to its longer wording. Kept the one part of 0.4.6 that was
  a clean win: `inputClass` still sets an explicit height so `<select>`
  dropdowns match text inputs.

## [0.4.6] - 2026-07-26

### Fixed

- **Config editor grid alignment.** Several small visual misalignments in
  the config editor forms: `<select>` dropdowns rendered at a different
  height than text inputs (no explicit height on either, so browsers sized
  them slightly differently); fields whose label wrapped onto a second
  line pushed their own input lower than same-row siblings with a shorter
  label; and checkboxes (`BoolField`) sharing a grid row with a taller
  label+input `Field` sat higher than that row's input. Fixed by giving
  every input/select a fixed height, reserving a consistent two-line-tall
  label area on every `Field`, and giving `BoolField` an opt-in
  `alignWithField` prop that reserves the same label-height space when it's
  used inside a field grid (left off for its other use as a standalone
  "Disable" toggle in a section header, where the reserved space would
  look wrong). Also shortened the one channel label long enough to wrap to
  three lines instead of two (`Squelch threshold, dBFS`), moving the
  trimmed detail into its existing tooltip.

## [0.4.5] - 2026-07-26

### Added

- **Validate config values that would crash RTLSDR-Airband at startup.**
  RTLSDR-Airband parses its config once at process start and hard-exits on
  many invalid values (non-power-of-two `fft_size`, negative `ampfactor`,
  `lowpass` below `highpass`, an unrecognized `modulation`, out-of-range
  `shout_metadata_delay`/`squelch_threshold`/`squelch_snr_threshold`/
  `notch_q`, mixer-nested output rules, etc.), which fails the systemd unit
  this panel manages. `backend/validate` only caught a subset of these;
  every remaining gap is now checked, each verified against the actual
  upstream C++ source (`config.cpp`, `rtl_airband.cpp`, `input-*.cpp`)
  rather than just the wiki, so every new check traces to a real fatal
  check upstream. Also adds HTML5 `min`/`max`/`step` hints on the
  frontend's plain numeric inputs for immediate feedback, backstopped by
  the same backend checks.

## [0.4.4] - 2026-07-26

### Fixed

- **Pending-restart tracking moved to the server.** Previously tracked as
  React state on the edit page, so restarting a *different* instance would
  clear the "changes pending restart" notice for the one actually still
  pending. Now persisted server-side in a small JSON file next to each
  instance's `.conf` (survives page refresh, browser close, and API
  process restarts), scoped correctly per instance.

### Added

- **Sidebar green dot + header pending-restart count.** Any instance with
  an unapplied save shows a green dot (with tooltip) next to its name in
  the sidebar; the header shows a click-to-expand count of how many
  instances are pending, backed by a shared `InstanceListContext` so the
  two never drift out of sync.

## [0.4.3] - 2026-07-25

### Added

- **Split "Save" from "Save and restart".** `Save` writes the config to the
  instance's `.conf` file without touching the running systemd unit — the
  process keeps running on its old in-memory config until an explicit
  restart, since RTLSDR-Airband has no live-reload. `Save and restart`
  (styled red, since it interrupts live audio) does both, behind a
  confirmation prompt. After a plain `Save`, a "Changes pending restart"
  badge appears next to the page title until the instance is restarted.
  Backend: `PUT /instances/:name` now accepts `?restart=false`
  (`InstanceService.updateConfig` takes a `{ restart }` option, defaulting
  to `true` to preserve existing behavior for any other caller).

## [0.4.2] - 2026-07-25

### Fixed

- **Unchecking "Upload to rdio-scanner" no longer discards the entered
  `rdio_scanner` fields.** Server, API key, talkgroup ID, etc. used to be
  wiped the instant the checkbox was unchecked, since the whole config
  block was set to `undefined`. It's now tracked with its own panel-only
  `disable` flag (`RdioScannerConfig.disable`, `backend/parser`): unchecking
  keeps the entered values and only flips that flag, so re-checking restores
  them instantly. RTLSDR-Airband itself has no concept of a "present but
  disabled" `rdio_scanner` block (its mere presence enables uploading), so
  the serializer omits the block from the written `.conf` whenever
  `disable` is true — functionally disabled on disk, exactly as before,
  just without losing the mid-edit form data. `backend/validate`'s
  `rdio_scanner`-requires-`split_on_transmission` check now also skips
  disabled blocks, since they won't be written and can't violate it.

## [0.4.1] - 2026-07-25

### Added

- **Collapsible devices, channels, and outputs.** Every device, channel/scan
  channel, output, and mixer in the config editor now renders as a
  collapsible section (chevron + one-line summary) and starts collapsed on
  page load. Expanding a device leaves its channels collapsed; expanding a
  channel leaves its outputs collapsed — each section tracks its own
  open/closed state independently. Aimed at busy instances where a device
  can carry a dozen-plus channels and the full field grid for all of them
  used to render at once.

### Changed

- **`Disable` moved into the section header**, next to `Remove`, for
  devices, channels/scan channels, outputs, and mixers — visible without
  expanding the section, instead of buried in the settings grid.

### Fixed

- **rdio-scanner `Talkgroup ID` field no longer starts pre-filled.** The
  input was bound directly to the required numeric field (seeded at `0`
  when rdio-scanner upload is enabled) with no empty-value handling, so it
  always showed a digit that had to be manually cleared before typing a
  real talkgroup ID. It now renders blank when unset and only writes a
  real value once the user types one.

## [0.4.0] - 2026-07-23

### Added

- **rdio-scanner call-upload support**, tracking the native support added in
  the [`rdio_api`](https://github.com/jschmall/RTLSDR-Airband/tree/rdio_api)
  fork branch. A `file` output can now carry a nested `rdio_scanner` block
  (`server`, `port`, `use_tls`, `api_key`, `system_id`, `system_label`,
  `talkgroup_id`, `talkgroup_label`, `talkgroup_tag`, `talkgroup_group`,
  `source_id`, `delete_after_upload`, `timeout_ms`, `max_retries`) that
  uploads each completed transmission to a
  [rdio-scanner](https://github.com/chuot/rdio-scanner) instance's
  call-upload API, in place of the old `post_write_script` + external CSV
  workaround. Covered end to end: parser round-trip (`backend/parser`), HTTP
  body shape validation (`backend/api`), a new semantic check enforcing that
  `rdio_scanner` requires `split_on_transmission` on the same output
  (matching RTLSDR-Airband's own startup validation, `backend/validate`),
  and a collapsible editor section on file outputs with tooltips for every
  field (`frontend`). Only takes effect against an RTLSDR-Airband binary
  built with `-DRDIO_SCANNER=ON` from that fork branch — the panel change
  alone has no effect on existing configs that don't set `rdio_scanner`.

## [0.3.1] - 2026-07-22

### Added

- **Hover tooltips on every config field.** The device, channel/scan-channel,
  output, mixer, and global settings editors now show a plain-language
  explanation on hover (`title` attribute + dotted-underline hint, matching
  the existing Stats page convention), sourced from a new
  `config-descriptions.ts`. Field labels are unchanged — tooltips add depth
  without cluttering the visible label text.
- **Device fields now adapt to device type and channel mode.** `Serial`/
  `Index` are hidden for SoapySDR devices (which are identified by
  `device_string` instead); `Center frequency` is hidden in scan mode
  (the dongle retunes per frequency, so it's unused). Switching a device's
  `type` or `mode` now strips fields that no longer apply (e.g. `buffers`,
  `device_string`, `centerfreq`) instead of leaving stale values sitting in
  the saved config.

### Fixed

- MiriSDR's `correction` field was labeled "ppm" like rtlsdr/soapysdr, but
  RTLSDR-Airband documents it in Hz for that device type. The label (and
  its tooltip) now switch units based on the selected device type.

## [0.3.0] - 2026-07-22

### Added

- **Scan-mode support.** Devices can now be configured with `mode = "scan"`
  and a single channel using `freqs` instead of `freq`. Per-frequency
  fields (`ampfactor`, `ctcss`, `notch`, `notch_q`, `bandwidth`,
  `squelch_threshold`, `squelch_snr_threshold`) accept either one value
  (applied to every scanned frequency) or a comma-separated list with one
  entry per frequency, matching RTLSDR-Airband's own config grammar —
  including the `0`/`-1.0` sentinel values scan mode uses to mean
  "auto-squelch" / "skip this frequency" / "keep the default". `labels`
  and `modulations` lists are also supported.
- **`squelch_threshold`**, alongside the existing `squelch_snr_threshold`,
  on both multichannel and scan-mode channels.
- **Top-level `mixers` block.** Channel outputs of type `mixer` can now
  route into an actual mixer definition (`name`, `disable`, `highpass`,
  `lowpass`, `outputs`) instead of a name with nothing behind it.
- New channel fields: `label`, `notch_q`, `highpass`, `lowpass`, `tau`,
  `disable`.
- New device fields: `mode`, `tau`, `disable`, and type-specific fields —
  `buffers` (rtlsdr), `num_buffers` (mirisdr), `device_string`/`channel`/
  `antenna` (soapysdr). The device type picker in the UI is now a dropdown
  (rtlsdr / mirisdr / soapysdr) instead of free text, and `gain` accepts
  either a number or a SoapySDR `component=value` string (omit entirely to
  enable AGC).
- New global fields: `pidfile`, `log_scan_activity`, `shout_metadata_delay`,
  `tau`.
- New semantic validation checks: scan-mode structural rules (exactly one
  channel per scan-mode device, per-frequency list lengths), device
  field requirements by type/mode (`gain`, `centerfreq`, `device_string`),
  mixer name references, and the `disable` cascade (at least one active
  device/channel/output, per RTLSDR-Airband's own startup constraints).

### Changed

- `Channel` is now a `MultichannelChannel | ScanChannel` union throughout
  the parser, validator, API, and frontend.
