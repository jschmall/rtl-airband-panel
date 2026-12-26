# User guide

How to use each part of rtl-airband-panel once it's installed. To install
it, see the [README](../README.md#installing). To run it as a service,
reach it from other devices or let it control systemd, see
[DEPLOYMENT.md](../DEPLOYMENT.md).

- [Instances](#instances)
- [Editing and saving](#editing-and-saving)
- [Applying changes without a restart](#applying-changes-without-a-restart)
- [Hardware](#hardware)
- [Statistics](#statistics)
- [Logs](#logs)
- [Themes and phones](#themes-and-phones)
- [Stock rtl_airband](#stock-rtl_airband)
- [Combining channels from different SDRs](#combining-channels-from-different-sdrs)
- [Settings](#settings)
- [Backups and moving to a new machine](#backups-and-moving-to-a-new-machine)
- [Troubleshooting](#troubleshooting)

## Instances

Each instance is one config file, `<name>.conf`, managed by a systemd
service of the same name, `<name>.service`. Pick any names you like.

![Overview](./screenshots/overview.png)

- **Overview** shows what the SDRs do now:
  - **Receives now** has a card for each channel that receives a
    transmission. Click a card to open its instance.
  - **Channels in each SDR window (MHz)** has one line for each SDR, lowest
    frequency first. The line is the SDR's **window**: the range around its
    center frequency where channels can go. Each mark is a channel, and a
    large green mark is a channel that receives now. A new channel fits in
    an empty part of the window without a change to the center frequency.
    Hover over a mark for its frequency and label.
  - A problem replaces the range on the right: *Failed*, *Stopped*,
    *SDR failed* or *Restart necessary*.

  Live data needs a control socket (see [Hardware](#hardware)).
  Without one, the lines show the configured channels only.
- **The left-hand list** shows every instance with its status light and
  its SDR's center frequency in MHz. Instances with a problem are at the top,
  with one word for the problem in place of the frequency. Hover over a row
  for the serial number and the status.
  The panel is as wide as the list needs, up to a quarter of the page; past
  that, long names are shortened. Drag the panel's right edge to set the
  width yourself (up to half the page), and double-click the edge to go
  back to automatic. The width is remembered in that browser. Type in the
  *Find an instance* box to find one by name, channel label, frequency or
  modulation.
- **+** adds an instance (config file and service). **Restart**
  is at the top of each instance's page, with rename and delete behind the
  **⋯** button.

## Editing and saving

![Instance editor](./screenshots/instance-editor.png)

An instance's page has five sections: **Devices**, **Mixers**, **Instance
settings**, **Service account** and **Logs**. Each one collapses, and
each device and mixer inside them does too. The page remembers which are
open separately for every instance, in your browser.

The settings that most people use are in view. The others are under
**Advanced**, which shows how many of them have a value. An empty field
shows its default. Point at a label to see what the setting does.

Each device, channel, output and mixer has a state:

- **On**: it operates.
- **Off**: rtl_airband ignores it, but its settings stay in the config
  (`disable = true`).
- **Standby** (channels and mixers): it's loaded but off, so you can turn
  it on later [without a restart](#applying-changes-without-a-restart)
  (`enabled = false`). This needs the fork.

The **⋯** button beside the state has Duplicate, Copy to channel and Remove.

Change what you need, then use the bar at the bottom of the page:

- **Save** writes the config. The running instance keeps its old settings
  until it's restarted, and it's marked *pending restart*.
- **Apply live** saves, then asks the running instance to pick up whatever
  it can without restarting. See the
  [next section](#applying-changes-without-a-restart).
- **Save and restart** saves and restarts that instance. Its audio drops
  for a few seconds.
- **Check config** runs the full check without saving.

As you edit, the bar says if your change needs a restart, or if you can
apply it without one. **Details** lists
exactly what changes, and which channels would briefly drop out.

**Mistakes are caught as you type.** Errors appear at the top of the page
and in the bar, and a config with errors can't be saved. Click an error to
jump to its field. The panel checks, among other things:
- channels outside the dongle's window;
- two channels landing in the same FFT bin;
- unsupported sample rates and CTCSS tones;
- decimals in settings rtl_airband only reads as whole numbers. A decimal
  in a Hz field would be read as MHz.

`Ctrl+S` saves.

![A channel and its outputs](./screenshots/channel-editor.png)

**Channels and outputs.** Each output type has a form: Icecast, file, UDP,
PulseAudio, Broadcastify Calls and mixers. The file form includes the
rdio-scanner uploads. To change the order of the channels, drag them. To
copy a channel, an output, a device or a mixer, click **Duplicate**.

**Broadcastify Calls.** The output type `broadcastify_calls` sends each
transmission of a channel to Broadcastify Calls. The editor offers it only
if the rtl_airband version of the instance has this function.

1. Get the system ID, the API key and the slot number from the page of your
   node on broadcastify.com.
2. Add an output to the channel, and select `broadcastify_calls`.
3. Type the three values. Use a different slot for each channel.

A scan channel and a mixer cannot have this output.

**Pending restarts.** A yellow banner lists instances whose saved config
isn't running yet, with a button to restart them all.

**Passwords.** Icecast passwords and API keys show as dots. If you do not
change the field, the panel keeps the value. To see the value, click
**Show**. If you copy an output while the field shows dots, the field in the
copy is empty. Type the password or the API key again in the copy.

## Applying changes without a restart

This needs the [fork](../README.md#which-rtlsdr-airband-do-i-need). To turn
it on for an instance:

1. Set **Control socket** in the instance's settings to a path unique
   to that instance, for example `/run/rtl-airband/<name>.sock`, and
   restart it once.
2. Make the instance run as the same user as the panel: set **Service
   account** on its page, or set `RTL_PANEL_DEFAULT_SERVICE_USER` for every
   instance (see [Settings](#settings)). The panel warns you if this is
   missing; without it, Apply live fails with a permission error.

![Apply live result](./screenshots/apply-live.png)

**What can change without a restart:**

- center frequency (a retune)
- sample rate on RTL-SDR dongles (the whole dongle pauses briefly)
- gain and tuner bandwidth on RTL-SDR and SoapySDR devices
- frequency correction (PPM) on RTL-SDR dongles
- turning automatic PPM correction on or off, once the device has been
  restarted with it set to **On** or **Standby**
- switching channels and mixers on or off (the states **On** and **Standby**)
- adding, editing and removing channels, as long as the device has spare
  capacity: set **Reserve channels** on the device (and **Reserve inputs**
  on any mixer those channels feed), then restart once. Editing a channel
  briefly drops it and the channels listed after it.

**What always needs a restart:** global settings, a mixer's own outputs
and filters, device serial numbers or buffers, the automatic PPM
correction's interval and limits, and adding or removing a device or
mixer. You don't need to remember this list: the bar at the
bottom of the editor tells you before you save.

After Apply live, the panel shows what was applied, what still needs a
restart, and anything that didn't take but can simply be retried, for
example after a brief hardware hiccup. A failed live change never stops
the instance; it keeps running with its previous settings.

## Hardware

![Hardware page](./screenshots/hardware.png)

The Hardware page shows every SDR, sorted by serial number, updating every
second. A healthy SDR is one line; click it to open its card. An SDR with a
problem opens by itself and says what's wrong. In an open card, **Edit
device** goes to its settings.

- **Headroom**: how far the strongest signal sits below the point where
  the dongle's ADC clips. Under 3 dB is marked low, and under 1 dB is
  clipping, which smears strong signals across the band.
- **Gain advice**, under the headroom, looks at the last 5 minutes at the
  current gain and aims to put the strongest peak about 6 dB below
  clipping:
  - **Decrease the gain** (amber) when peaks come within 3 dB of clipping;
  - **You can increase the gain** (blue) when no peak came within 12 dB;
  - suggested gains are steps the tuner supports.

  Before giving advice it waits for 2 minutes of readings and says
  "Measurement in progress", except when samples are clipping right now.
  The panel records readings in the background, even with the page
  closed, so opening it usually gives advice straight away.
- **Noise floor**: the median across the SDR's channels.
- **Frequency error**: how far received carriers sit from their configured
  frequencies, in ppm. All channels on one dongle share its oscillator, so
  this is the dongle's drift, and the page suggests the `correction` that
  would cancel it.
  - **The suggestion is the value to set,** not an amount to add. Set it
    and restart the instance.
  - **"Correction is correct"** appears once the error is under 0.75 ppm.
  - **It needs transmissions:** nothing shows until a few have been heard.
  - **With automatic PPM correction on,** there's no suggestion: the tile
    shows the error that remains instead (see below).
- **Buffer overflows and clipped samples**: running totals and per-second rates.
- **Settings**: center frequency, window, gain and correction.
- **Channels**: a per-channel table of signal, noise and frequency offset.

### Automatic PPM correction

An RTL-SDR device can correct its own frequency error (fork v6.6.0 and
later). In the device editor, set **Automatic correction** to **On**.
When the squelch is open, rtl_airband measures the frequency error of each
received carrier. At each interval, it moves the correction a small step
toward the median error. It starts from the **Correction** of the device.
Set that to your best known value.

- **Standby** keeps the setting in the config, but the function is off.
  When you add the setting, you must restart the instance one time. After
  that, you can set it to on or off with **Apply live**.
- **A channel can stay out of the correction** (fork v7.8.0 and later).
  In the **Advanced** settings of the channel, clear **Use for automatic
  correction**. Do this for a digital channel that has no carrier, such as
  a P25 control channel. The channel continues to play and record. When you
  apply this change live, the audio of that channel and of the channels
  after it on the same device stops for a short time.
- **The panel does not save the correction automatically.** On the Hardware page,
  the **Automatic correction** row shows the live correction and the saved
  correction. If they are different, click **Save N ppm to the config…**.
  The editor opens with that value. Examine it, then click Save or Apply
  live. After a restart, automatic correction starts from the saved value.
- **It stops if the error increases.** If the error increases after two
  adjustments in sequence, rtl_airband sets the saved correction again and
  stops the function. The Hardware page shows the reason. Restart the
  instance to start the function again.
- **Continuous transmitters** (weather radio, control channels) need a
  fixed **Squelch level** on their channel. Without it, the squelch does
  not open and there are no measurements.

Live readings need an instance running the bundled fork (v6.4.0 or later)
with `control_socket_path` set. Other instances show their configured
values and say why they aren't live.

## Statistics

![Statistics page](./screenshots/stats.png)

The Statistics page charts each channel's signal against its squelch level over
the last hour, 6 hours or day, with the channel's counters below, then the device
and output counters in closed sections. An
instance needs `stats_filepath` set in its config for this. History is
kept for 7 days by default.

## Logs

Each instance's page has a live log viewer, in its **Logs** section. Turn
on JSON logging there (fork only) for cleaner, structured log lines; this
restarts the instance.

## Errors

The **Errors** page is a record of the problems of all instances. The newest
entry is first. The panel keeps the entries for the same time as the
statistics (7 days by default). The page contains these entries:

- **Log errors and warnings.** They come from the systemd journal of each
  instance. If JSON logs are on, the panel uses the level that rtl_airband
  gives. If they are off, the panel finds the lines by words such as *error*,
  *failed* or *lost connection*. These entries show **Found by keyword**. If
  the same problem occurs again in one minute, the panel counts it and does
  not add an entry.
- **Counter increases.** Examples are Icecast disconnections, files and
  uploads that failed, lost UDP packets, buffer overflows and output overruns.
  Each counter has a maximum of one entry in a minute, with the sum of the
  increases.
- **systemd problems.** The service of an instance failed, stopped or
  restarted, and the panel did not cause it.

Lines across the list show each restart and each change that you applied
live. Thus, you can see if a problem started before or after a change. You can
show one instance only, or errors only. A blue bar shows the entries that are
new after your last visit in this browser. To see the possible causes of an
entry, click **How to correct this**. The full guide is below the list.

**Slow outputs.** With RTLSDR-Airband v7.9.0 and later, a log line that starts
with `Output thread held` shows which output stopped the other outputs. If
this takes more than 125 ms, audio is lost. The **Output counters** on the
Statistics page show how frequently this occurred for each output.

The **Errors** link in the menu shows the number of errors and warnings that
nobody acknowledged. To clear the list and the number, click **Acknowledge
all**. This applies to all instances and all browsers. The panel does not
delete the entries. To see them again, select **Show acknowledged errors**.

## Themes and phones

The bottom of the left-hand list switches between automatic (follows your
system), dark and light.

On a phone or a small tablet the layout changes:
- **Overview, Hardware, Statistics and Errors** are tabs along the bottom, or a
  strip on the left when the phone is on its side. The instances, and the
  theme switch, are behind the **☰** button.
- In the editor, devices, channels and outputs open as full-width sections.
  Their state is in the **⋯** menu at the end of each row, with the other
  actions. A row that isn't on says so beside its name.
- Hardware channel readings and Statistics device counters are lists instead of
  tables on an upright phone.

<p>
  <img src="./screenshots/overview-light.png" alt="Overview in the light theme" width="68%">
  <img src="./screenshots/overview-phone.png" alt="Overview on a phone" width="28%">
</p>

## Stock rtl_airband

The panel checks which rtl_airband each instance runs and shows it next to
the instance's name. On an instance running a build other than the
[jschmall fork](https://github.com/jschmall/RTLSDR-Airband), the basics
still work:
- **Saving** always restarts the instance; there's no Apply live.
- **Fork-only settings** are marked "needs the fork". Ones a stock build
  ignores are warnings. The one it won't start with, a `mixer_remote`
  output, blocks saving.
- **JSON logging** can't be turned on.

If the panel can't tell which build an instance runs, nothing is locked.

## Combining channels from different SDRs

With the fork, a mixer in one instance can take audio from a channel in
another instance on the same machine. This is useful for building one
mixed stream out of several dongles. On the sending channel, add an output
of type **mixer_remote**. On the receiving mixer, add a **Remote input**
with the same path and stream ID:

```
# sending instance, on a channel:
outputs: ( { type = "mixer_remote"; dest_path = "/run/rtl-airband/mymix.sock"; stream_id = 0; } );

# receiving instance:
mixers: { mymix: {
  remote_inputs: ( { listen_path = "/run/rtl-airband/mymix.sock"; stream_id = 0; label = "site 2"; } );
  outputs: ( /* ... */ );
}; };
```

Both instances must run as the same user. Several senders can share one
path as long as each has its own stream ID. Remote inputs only connect when
the receiving instance starts, so changing them always needs a restart.

## Settings

Settings can be given as command-line options
(`rtl-airband-panel --port 8080`), environment variables
(`RTL_PANEL_PORT=8080`), or a settings file: a `.env` file in the current
folder, `--env-file <path>`, or the `panel.env` file when running as a
service ([DEPLOYMENT.md](../DEPLOYMENT.md)). If a setting appears more than
once, the command line wins, then the environment, then the file. See
[`.env.example`](../.env.example) for a template, and
`rtl-airband-panel --help` for the full list.

| Setting | Option | Default | What it does |
|---|---|---|---|
| `RTL_PANEL_INSTANCES_DIR` | `--instances-dir` | `/etc/rtl-airband-panel/instances` | Folder holding the `<name>.conf` files. The panel keeps its own bookkeeping files here too (names starting with `.`); leave those alone |
| `RTL_PANEL_SYSTEMD_MODE` | `--systemd-mode` | `mock` | `mock` never touches systemd (safe mode); `sudo` really starts, stops and restarts services. See [DEPLOYMENT.md](../DEPLOYMENT.md#allowing-real-systemd-control-sudo-mode) |
| `RTL_PANEL_SUDO_UNIT_PREFIX` | `--sudo-unit-prefix` | empty | Only manage services whose names start with this, e.g. `rtl_`. Recommended if your instance names share a prefix |
| `RTL_PANEL_RTL_AIRBAND_BIN` | `--rtl-airband-bin` | `/usr/local/bin/rtl_airband` | The `rtl_airband` program new instances run |
| `RTL_PANEL_UNIT_DIR` | `--unit-dir` | `/etc/systemd/system` | Where service files for new instances are written |
| `RTL_PANEL_DEFAULT_SERVICE_USER` / `_GROUP` | `--default-service-user` / `--default-service-group` | empty | User and group instances run as, unless set on the instance's page. Set to the panel's own user for [live apply](#applying-changes-without-a-restart) |
| `RTL_PANEL_HOST` | `--host` | `127.0.0.1` | Network address to listen on. The default is this machine only; `0.0.0.0` means every network |
| `RTL_PANEL_PORT` | `--port` | `3000` | Port to listen on |
| `RTL_PANEL_PASSWORD` | `--password` | none | Login password. Required when the panel is reachable from other machines |
| `RTL_PANEL_USERNAME` | `--username` | `admin` | Login username |
| `RTL_PANEL_ALLOWED_HOSTS` | `--allowed-hosts` | none | Address(es) people use to reach the panel through a reverse proxy, e.g. `panel.example.com`. See [DEPLOYMENT.md](../DEPLOYMENT.md#running-behind-a-reverse-proxy) |
| `RTL_PANEL_ALLOW_UNAUTHENTICATED` | `--allow-unauthenticated` | `false` | Allow access from other machines without a password. Anyone who can reach the panel can then change your configs |
| `RTL_PANEL_STATS_DB_PATH` | `--stats-db-path` | `~/.rtl-airband-panel/stats.db` | Where stats history is stored |
| `RTL_PANEL_STATS_RETENTION_DAYS` | `--stats-retention-days` | `7` | How many days of stats history to keep; `0` keeps everything |
| `RTL_PANEL_STATS_POLL_INTERVAL_MS` | `--stats-poll-interval-ms` | `15000` | How often stats are collected, in milliseconds |
| `RTL_PANEL_STATS_PRUNE_INTERVAL_MS` | `--stats-prune-interval-ms` | `3600000` | How often old stats are cleaned up, in milliseconds |
| `RTL_PANEL_CONTROL_SOCKET_TIMEOUT_MS` | `--control-socket-timeout-ms` | `8000` | How long Apply live waits for an answer, in milliseconds |
| `RTL_PANEL_HARDWARE_POLL_INTERVAL_MS` | `--hardware-poll-interval-ms` | `1000` | How often the Hardware page's live readings refresh while someone has it open, in milliseconds |
| `RTL_PANEL_HARDWARE_BACKGROUND_POLL_INTERVAL_MS` | `--hardware-background-poll-interval-ms` | `15000` | How often the Hardware page's readings are recorded while nobody has it open, so its gain advice opens with recent history, in milliseconds (`0` turns it off) |
| `RTL_PANEL_LOG_LEVEL` | `--log-level` | `info` | How much the panel logs: `error`, `warn`, `info`, `debug` |
| `RTL_PANEL_LOG_FILE` | `--log-file` | none | Write the panel's log to this file instead of the system journal |

## Backups and moving to a new machine

- **Every save keeps the previous version** of that instance's config in
  `.backups/<name>/` inside the instances folder (the last 10 per
  instance).
- **Export and import** every instance's config (including passwords) from
  the command line:

  ```bash
  curl -u admin:yourpassword http://localhost:3000/api/instances/export > instances.json
  curl -u admin:yourpassword -H 'content-type: application/json' \
       --data @instances.json http://localhost:3000/api/instances/import
  ```

  Import creates the instances that don't exist yet and skips those that
  do. Leave out `-u ...` if the panel has no password.
- **Stats history** (`stats.db`) can be thrown away at any time; the panel
  starts a new one.

## Troubleshooting

**Statuses all say "Unknown".** The panel is in safe mode
(`RTL_PANEL_SYSTEMD_MODE=mock`). That's expected when trying it out; see
[DEPLOYMENT.md](../DEPLOYMENT.md) to let it control your services.

**"Refusing to listen on 0.0.0.0 without authentication".** Set
`RTL_PANEL_PASSWORD` when the panel is reachable from other machines.

**Apply live says "permission denied" or "unreachable".** The instance
must run as the same user as the panel (see
[Applying changes without a restart](#applying-changes-without-a-restart)),
have a control socket path, and have been restarted since that path was
set.

**Status checks or restarts fail with a sudo error.** Install or update the
sudoers rule
([DEPLOYMENT.md](../DEPLOYMENT.md#allowing-real-systemd-control-sudo-mode)).
Rules from older versions of the panel are missing a permission the
current one needs.

**"Host not allowed" behind a reverse proxy.** Add the address you use to
`RTL_PANEL_ALLOWED_HOSTS` and pass the `Host` header through
([DEPLOYMENT.md](../DEPLOYMENT.md#running-behind-a-reverse-proxy)).

**My comments disappeared from a config file.** The panel rewrites the
whole file on every save and doesn't keep comments. The previous version,
with comments, is in `.backups/<name>/`.

**A setting won't take a decimal.** rtl_airband reads some settings only as
whole numbers, and the panel won't save a decimal there. In Hz fields,
rtl_airband would read a decimal as MHz.

**The Statistics page is empty.** The instance needs `stats_filepath` set, and
needs to be running for a few minutes to collect history.

**The Hardware page says "Not live".** The reason is shown next to the
instance name. Usually the instance either has no `control_socket_path` or
runs an `rtl_airband` older than fork v6.4.0. The control socket also only
accepts connections from the same user, so the instance's service must run
as the panel's user.

**The Hardware page says "Measurement in progress".** It waits for 2 minutes
of readings at the current gain before advising. After you change the gain
it starts over.

**Something else.** Check the panel's log with
`journalctl -u rtl-airband-panel`, and include `rtl-airband-panel --version`
when you report a problem.
