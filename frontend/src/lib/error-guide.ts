import type { ErrorLogEvent } from "../api/client.js";
import { isMarker } from "./error-log.js";

export type GuideCategory =
  | "Service"
  | "SDR hardware"
  | "Streams and outputs"
  | "Recording files"
  | "Frequency correction"
  | "Sockets and ports";

export const GUIDE_CATEGORIES: readonly GuideCategory[] = [
  "Service",
  "SDR hardware",
  "Frequency correction",
  "Streams and outputs",
  "Recording files",
  "Sockets and ports",
];

/** One kind of problem the Errors page can show, with what usually causes it and how to fix it. */
export interface GuideEntry {
  /** Stable anchor: the key's entry is `guide-<id>`. */
  id: string;
  category: GuideCategory;
  title: string;
  /** One or two sentences: the tooltip on a matching event. */
  summary: string;
  causes: readonly string[];
  fixes: readonly string[];
  /** An event matches on its kind, its counter metric, or (log lines) its message. */
  match: { kinds?: readonly string[]; metrics?: readonly string[]; patterns?: readonly RegExp[] };
}

/**
 * The catalog, most specific first: an event gets the first entry that
 * matches. Message patterns are taken from the log lines rtl_airband (the
 * bundled fork), librtlsdr and systemd actually write.
 */
export const ERROR_GUIDE: readonly GuideEntry[] = [
  // ---- Service ----
  {
    id: "unit-failed",
    category: "Service",
    title: "The instance failed",
    summary: "rtl_airband stopped because of an error. Usually, the log lines before this entry show the cause.",
    causes: [
      "rtl_airband could not open an SDR. The SDR is disconnected, its serial number is incorrect, or a different instance uses it.",
      "The config has a value that rtl_airband does not accept.",
      "rtl_airband had a software failure, or the computer had no more memory.",
    ],
    fixes: [
      "Read the error lines before this entry, or open the logs of the instance.",
      "On the Hardware page, make sure that each SDR is connected.",
      "Correct the cause, then restart the instance from its page.",
    ],
    match: { kinds: ["unit-failed"], patterns: [/Failed with result/i, /Main process exited, code=(exited|killed|dumped)/i] },
  },
  {
    id: "unit-stopped",
    category: "Service",
    title: "The instance stopped, but not from the panel",
    summary: "A person or a program stopped the service, or the computer shut down.",
    causes: [
      "A person or a script used `systemctl stop`.",
      "The computer shut down or restarted.",
      "A different tool controls the same service.",
    ],
    fixes: [
      "If this was not correct, restart the instance from its page.",
      "If a different tool controls the service, stop that tool. Only the panel must control it.",
    ],
    match: { kinds: ["unit-stopped"] },
  },
  {
    id: "unexpected-restart",
    category: "Service",
    title: "The instance restarted, but not from the panel",
    summary: "The instance started again without a command from the panel. Usually, systemd restarts it after a failure.",
    causes: [
      "rtl_airband stopped because of a failure, and systemd started it again.",
      "A person used `systemctl restart`.",
    ],
    fixes: [
      "Read the errors before this restart. They show the cause.",
      "If the instance restarts again and again, correct the cause.",
    ],
    match: { kinds: ["unexpected-restart"] },
  },

  // ---- Frequency correction ----
  {
    id: "auto-ppm-disabled",
    category: "Frequency correction",
    title: "Automatic correction stopped",
    summary: "The adjustments increased the frequency error. rtl_airband went back to the correction in the config and stopped automatic correction until the next restart.",
    causes: [
      "A transmitter was not on its correct frequency.",
      "Different radios on one frequency had different errors. This is usual on low frequencies.",
      "The correction in the config is far from the correct value.",
      "Interference or a weak signal gave incorrect measurements.",
    ],
    fixes: [
      "On the Hardware page, read the frequency error. Set the correction in the config, then restart the instance.",
      "If many different radios use the channels, set \"Minimum channels in agreement\" to 2.",
      "For frequencies below approximately 133 MHz, increase \"Error to ignore\". These two settings need fork v7.3.0 or newer.",
    ],
    match: { patterns: [/auto_ppm disabled/i, /auto_ppm failed to set correction/i] },
  },
  {
    id: "auto-ppm-limit",
    category: "Frequency correction",
    title: "Automatic correction is at its limit",
    summary: "The necessary correction is larger than the maximum in the config, so rtl_airband does not increase it.",
    causes: [
      "The error of the SDR is larger than the limit. This is usual for a cold SDR without a TCXO.",
      "A transmitter was not on its correct frequency.",
    ],
    fixes: [
      "On the Hardware page, read the frequency error. If it stays the same, set a correction that is nearer to it, or increase \"Maximum correction\".",
      "Use an SDR with a TCXO. Its frequency changes much less.",
    ],
    match: { patterns: [/auto_ppm wants/i] },
  },

  // ---- SDR hardware ----
  {
    id: "sdr-open-failed",
    category: "SDR hardware",
    title: "rtl_airband could not open the SDR",
    summary: "rtl_airband could not open an SDR when it started. The instance or the device does not operate.",
    causes: [
      "The SDR is disconnected, or its serial number is not the same as in the config.",
      "A different instance or program uses the SDR.",
      "The Linux TV driver (dvb_usb_rtl28xxu) uses the SDR. The log then shows \"usb_claim_interface error -6\".",
      "The user account of the service does not have access to the USB device.",
    ],
    fixes: [
      "Compare the serial number in the config with the output of `rtl_test`.",
      "Make sure that only one instance uses each serial number.",
      "Add `blacklist dvb_usb_rtl28xxu` to a file in /etc/modprobe.d/. Then disconnect the SDR and connect it again.",
      "Install the udev rules for rtl-sdr, or add the user account to the plugdev group.",
    ],
    match: {
      patterns: [
        /Failed to open (rtlsdr|SoapySDR) device/i,
        /device\(s\) failed to initialize/i,
        /All receivers failed/i,
        /usb_claim_interface/i,
        /Kernel driver is active/i,
        /No supported devices found/i,
      ],
    },
  },
  {
    id: "sdr-lost",
    category: "SDR hardware",
    title: "The SDR stopped",
    summary: "An SDR stopped sending samples, and rtl_airband turned it off. Its channels have no audio until you restart the instance.",
    causes: [
      "The USB connection failed because of a loose cable, a defective hub or insufficient power.",
      "The SDR is too hot.",
    ],
    fixes: [
      "Look for USB messages in `dmesg` at the same time.",
      "Use a USB hub with its own power supply and short cables. Make sure that air can move around the SDR.",
      "After you correct the hardware, restart the instance.",
    ],
    match: { patterns: [/async read failed/i, /readStream failed/i, /Device #\d+ failed, disconnecting/i, /device is down/i] },
  },
  {
    id: "tuner-setting-failed",
    category: "SDR hardware",
    title: "The tuner did not accept a setting",
    summary: "The SDR did not accept a value for the gain, the frequency, the sample rate, the bandwidth or the correction.",
    causes: [
      "The tuner cannot use this value.",
      "The SDR or its USB connection is defective. The same setting then works after you connect the SDR again.",
    ],
    fixes: [
      "Use a sample rate that the SDR can use. For an RTL-SDR, 2.4 MSPS or less is safe.",
      "Use a gain step of the tuner. The Hardware page shows the gain that the tuner uses.",
      "In scan mode, one failure is not a problem, because rtl_airband tries again. If there are many failures, examine the hardware.",
    ],
    match: {
      patterns: [
        /Failed to (set|initialize|apply|disable|activate|read supported|find a suitable) .*(gain|freq|frequency|centerfreq|sample[ _]rate|bandwidth|correction|AGC|antenna|stream|sample formats)/i,
        /Failed to retune/i,
        /Failed to set up stream/i,
        /no supported sample format/i,
        /failed to read supported sampling rate/i,
        /Failed do stop device/i,
      ],
    },
  },
  {
    id: "buffer-overflow",
    category: "SDR hardware",
    title: "Buffer overflows",
    summary: "rtl_airband was slower than the SDR and lost samples. The audio has gaps.",
    causes: [
      "The computer does not have sufficient CPU for the channels and the sample rate.",
      "Many SDRs use the same USB controller.",
      "A different program uses the CPU for short times.",
    ],
    fixes: [
      "Decrease the sample rate, or move some channels to a different SDR.",
      "Connect the SDRs to different USB controllers. Use `lsusb -t` to examine them.",
      "Use `top` to find the programs that use the CPU.",
    ],
    match: { metrics: ["buffer_overflow_count"], patterns: [/buffer overflow/i] },
  },
  {
    id: "outside-bandwidth",
    category: "SDR hardware",
    title: "A channel is not in the SDR window",
    summary: "The SDR does not receive the frequency of this channel, so the channel has no audio.",
    causes: [
      "The channel is too far from the center frequency.",
    ],
    fixes: [
      "Move the center frequency nearer to the channel, increase the sample rate, or move the channel to a different SDR. The editor shows the SDR window.",
    ],
    match: { patterns: [/outside of SDR operating bandwidth/i] },
  },

  // ---- Streaming & outputs ----
  // Before icecast: these lines can end with curl's "Could not connect to server".
  {
    id: "broadcastify-calls",
    category: "Streams and outputs",
    title: "Broadcastify Calls upload problems",
    summary: "rtl_airband could not send a call to Broadcastify Calls. The other outputs continue.",
    causes: [
      "The system ID, the API key or the slot is incorrect.",
      "The upload style of the node is not \"Generic\".",
      "The clock of the computer is incorrect. Broadcastify refuses a call that is more than 15 seconds late.",
      "The network is slow, or Broadcastify does not accept calls at this time.",
    ],
    fixes: [
      "Compare the system ID, the API key and the slot with the page of your node on broadcastify.com.",
      "If the log shows \"cannot upload\" or \"has no slot\", the uploads stop. Correct the settings and apply the change. If you changed the node, restart the instance.",
      "Make sure that the clock is synchronized. Use `timedatectl`.",
      "Make sure that this computer can connect to the internet.",
    ],
    match: {
      metrics: [
        "broadcastify_calls_rejected_count",
        "broadcastify_calls_late_count",
        "broadcastify_calls_queue_drop_count",
        "broadcastify_calls_register_failure_count",
        "broadcastify_calls_audio_failure_count",
      ],
      patterns: [/broadcastify_calls: (?!lame_)/i],
    },
  },
  {
    id: "icecast",
    category: "Streams and outputs",
    title: "Icecast connection problems",
    summary: "An Icecast output has no connection to its server. rtl_airband tries again, but the listeners hear nothing.",
    causes: [
      "The Icecast server does not operate, or the network cannot find it.",
      "The server, the port, the mountpoint, the user name or the password is incorrect.",
      "A different source uses the same mountpoint.",
      "The network is too slow. The log then shows \"Exceeded max backlog\".",
      "If the line is about metadata, only the stream title failed. The audio continues.",
    ],
    fixes: [
      "Make sure that this computer can connect to the server. Use `curl http://server:port/`.",
      "In the editor, examine the server, the port, the mountpoint, the user name and the password.",
      "Make sure that only one channel uses each mountpoint.",
      "If the network is slow, decrease the bit rate.",
    ],
    match: {
      metrics: ["icecast_disconnect_count"],
      patterns: [/Lost connection to/i, /Could not connect to/i, /Exceeded max backlog/i, /Closing connection to/i, /shout metadata/i, /Icecast metadata for /i],
    },
  },
  {
    id: "mp3-encode",
    category: "Streams and outputs",
    title: "The MP3 encoder failed",
    summary: "The MP3 encoder failed, and some audio is lost.",
    causes: [
      "The computer does not have sufficient memory.",
      "The encoder cannot use this bit rate with this sample rate.",
    ],
    fixes: [
      "Make sure that the computer has free memory.",
      "Use a standard bit rate, for example 16 kbps to 64 kbps.",
    ],
    match: { metrics: ["lame_encode_failure_count"], patterns: [/lame_/i, /lamebuf/i, /LameTone/i] },
  },
  {
    id: "output-overrun",
    category: "Streams and outputs",
    title: "Outputs are too slow",
    summary: "An output was too slow. If it stops the other outputs for more than 125 ms, audio is lost.",
    causes: [
      "The rtl_airband version is before fork v7.2.0, and the sample rate is less than 2.56 MSPS. The SDR then sends too much data at one time.",
      "The rtl_airband version is before fork v7.4.1. A slow Icecast server or disk can then stop all the outputs for a short time.",
      "A disk or a network connection is slow.",
      "The computer does not have sufficient CPU.",
    ],
    fixes: [
      "Use the rtl_airband version that comes with the panel. Keep the \"USB transfer size\" field empty.",
      "Find the log line that starts with \"Output thread held\". It shows the slow output. rtl_airband v7.9.0 and later write this line.",
      "Look for file errors or stream errors at the same time. Usually, they are the cause.",
      "Examine the CPU load and the disk speed.",
    ],
    match: { metrics: ["output_overrun_count"], patterns: [/queue overrun/i, /Output thread held/i] },
  },
  {
    id: "udp-stream",
    category: "Streams and outputs",
    title: "UDP stream problems",
    summary: "A UDP output could not send its audio, or it lost packets.",
    causes: [
      "The network cannot find the destination host name.",
      "A packet is larger than the buffer of the output.",
    ],
    fixes: [
      "Examine the destination address and the port of the output.",
      "If the packets are too large, report this problem with the settings of the output.",
    ],
    match: { metrics: ["udp_stream_dropped_packet_count"], patterns: [/udp_stream:/i] },
  },
  {
    id: "pulse",
    category: "Streams and outputs",
    title: "PulseAudio problems",
    summary: "A PulseAudio output has no connection to its server.",
    causes: [
      "The rtl_airband version that comes with the panel does not include PulseAudio.",
      "The PulseAudio server does not operate, or the user account of the service has no access to it.",
    ],
    fixes: [
      "Examine the server address of the output.",
      "Make sure that the PulseAudio server accepts connections from the user account of the instance.",
      "To use PulseAudio, make your own rtl_airband build.",
    ],
    match: { metrics: ["pulse_disconnect_count"], patterns: [/pulse: /i] },
  },
  {
    id: "rdio-scanner",
    category: "Streams and outputs",
    title: "rdio-scanner upload problems",
    summary: "rtl_airband could not upload some recordings, or the upload queue was full.",
    causes: [
      "The server address or the API key is incorrect.",
      "The rdio-scanner server does not operate, or the network cannot find it.",
      "The server was unavailable for a long time, and the queue became full.",
    ],
    fixes: [
      "Examine the server address and the API key of the output. HTTP status 401 or 403 is a key problem. Status 404 is an address problem.",
      "Make sure that rdio-scanner has the system ID and the talkgroup ID.",
      "Make sure that this computer can connect to the server.",
    ],
    match: { metrics: ["rdio_scanner_upload_failure_count", "rdio_scanner_queue_drop_count"], patterns: [/rdio_scanner:/i] },
  },

  // ---- Recording files ----
  {
    id: "file-write",
    category: "Recording files",
    title: "rtl_airband could not write the recordings",
    summary: "A file output could not make or write a file. It is possible that the output stopped.",
    causes: [
      "The folder does not exist, or the user account of the instance cannot write to it.",
      "The disk is full.",
      "A network disk is not available.",
    ],
    fixes: [
      "Make the folder and give the user account permission to write. Use `ls -ld <folder>` to examine it.",
      "Make sure that the disk has free space. Use `df -h`.",
      "After you correct the cause, restart the instance. An output that stopped does not start again by itself.",
    ],
    match: {
      metrics: ["file_write_failure_count"],
      patterns: [
        /Cannot (write to|open output file)/i,
        /Could not (create directory|rename|delete)/i,
        /Problem writing/i,
        /Short write/i,
        /dated subdirectory/i,
        /Output disabled/i,
        /post_write_script/i,
      ],
    },
  },

  // ---- Sockets & ports ----
  {
    id: "control-socket",
    category: "Sockets and ports",
    title: "Control socket problems",
    summary: "The control socket did not start, or it did not accept the panel. Live data and live changes are not available.",
    causes: [
      "The instance and the panel use different user accounts. The log then shows \"rejected connection from a different uid\".",
      "The folder of the socket does not exist, the user account cannot write to it, or the path is too long.",
    ],
    fixes: [
      "On the page of the instance, set the service account to the user account of the panel.",
      "Make sure that the folder of the control socket exists and that the user account can write to it.",
    ],
    match: { patterns: [/control_socket:/i] },
  },
  {
    id: "port-in-use",
    category: "Sockets and ports",
    title: "A statistics or mixer socket did not start",
    summary: "rtl_airband could not use the port or the path for the statistics server or for a mixer input.",
    causes: [
      "A different instance or program uses the same port or path.",
      "The address is not valid.",
    ],
    fixes: [
      "Give each instance its own statistics port and mixer input paths.",
      "Find the program that uses the port. Use `ss -ltnp | grep <port>`.",
    ],
    match: { patterns: [/stats_http:/i, /mixer_remote:/i] },
  },

  // Last: a catch-all for crash lines, so a more specific entry wins first.
  {
    id: "crash",
    category: "Service",
    title: "Software failure or no more memory",
    summary: "rtl_airband had a software failure, or the computer had no more memory.",
    causes: [
      "The computer does not have sufficient memory. This can occur with many MP3 outputs on a small computer.",
      "rtl_airband has a software error.",
    ],
    fixes: [
      "Make sure that the computer has free memory. Use `free -h`.",
      "Decrease the number of channels or outputs, or use lower bit rates.",
      "If it occurs again with sufficient memory, report it. Include the log lines and the config, but remove the passwords.",
    ],
    match: { patterns: [/out of memory/i, /segmentation fault|segfault|core[- ]dump|\/SEGV|\/ABRT/i, /calloc\(|realloc\(/] },
  },
];

const metricOf = (e: ErrorLogEvent): string | null => (typeof e.detail?.metric === "string" ? e.detail.metric : null);

/** The guide entry for an event, or null for restart markers and anything the catalog doesn't cover. */
export function guideFor(e: ErrorLogEvent): GuideEntry | null {
  if (isMarker(e) && e.kind !== "unexpected-restart") return null;
  const metric = metricOf(e);
  for (const entry of ERROR_GUIDE) {
    const m = entry.match;
    if (m.kinds?.includes(e.kind)) return entry;
    if (e.kind === "counter" && metric && m.metrics?.includes(metric)) return entry;
    if (e.kind === "log" && m.patterns?.some((p) => p.test(e.message))) return entry;
  }
  return null;
}

/** How many of these events each guide entry covers, by entry id. */
export function guideCounts(events: readonly ErrorLogEvent[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const e of events) {
    const g = guideFor(e);
    if (g) counts.set(g.id, (counts.get(g.id) ?? 0) + 1);
  }
  return counts;
}
