/** "buffer_overflow_count" -> "Buffer Overflow", "channel_squelch_counter" -> "Squelch", "process_cpu_seconds_total" -> "Process Cpu Seconds" */
export function titleCaseMetric(metric: string): string {
  const stripped = metric.replace(/^channel_/, "").replace(/_(count|counter|total)$/, "");
  return stripped
    .split("_")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/** {device: "0"} -> "Device 0", {mixer: "a", input: "1"} -> "Mixer a, Input 1" */
export function humanizeLabels(labels: Record<string, string>): string | undefined {
  const entries = Object.entries(labels);
  if (entries.length === 0) return undefined;
  return entries.map(([key, value]) => `${key.charAt(0).toUpperCase()}${key.slice(1)} ${value}`).join(", ");
}

/** process_cpu_seconds_total rounded to the nearest hundredth, e.g. 187.652341 -> "187.65". "—" if not yet reported. */
export function formatCpuSeconds(seconds: number | undefined): string {
  return seconds === undefined ? "—" : seconds.toFixed(2);
}

/**
 * Plain-English display names for device/output metrics that would otherwise
 * fall back to titleCaseMetric()'s naive title-casing (e.g. "Icecast
 * Disconnect Count") -- covers the metrics that show up in the Device
 * counters table and the Output stats cards.
 */
const FRIENDLY_METRIC_LABELS: Record<string, string> = {
  buffer_overflow_count: "Buffer overflows",
  buffer_underrun_count: "Buffer underruns",
  output_overrun_count: "Output overruns",
  centerfreq_retune_failure_count: "Retune failures",
  process_cpu_seconds_total: "CPU time (s)",
  icecast_disconnect_count: "Icecast disconnections",
  icecast_backlog_exceeded_count: "Icecast queue too full",
  pulse_underflow_count: "PulseAudio underflows",
  pulse_overflow_count: "PulseAudio overflows",
  input_overrun_count: "Input overruns",
  device_ppm_correction: "Correction (ppm)",
  device_auto_ppm_residual_ppm: "Frequency error (ppm)",
  device_auto_ppm_adjustment_count: "Automatic adjustments",
  icecast_tx_tag_update_count: "Icecast title updates",
  icecast_metadata_failure_count: "Icecast title update failures",
  icecast_metadata_superseded_count: "Icecast title updates replaced",
  lame_encode_failure_count: "MP3 encoder failures",
  file_write_failure_count: "File write failures",
  udp_stream_dropped_packet_count: "Lost UDP packets",
  pulse_disconnect_count: "PulseAudio disconnections",
  rdio_scanner_queue_drop_count: "Uploads lost from the rdio-scanner queue",
  rdio_scanner_upload_failure_count: "rdio-scanner upload failures",
  output_slow_count: "Slow output events",
  broadcastify_calls_uploaded_count: "Calls sent to Broadcastify",
  broadcastify_calls_duplicate_count: "Calls that Broadcastify had before",
  broadcastify_calls_rejected_count: "Calls that Broadcastify refused",
  broadcastify_calls_late_count: "Calls sent too late to Broadcastify",
  broadcastify_calls_queue_drop_count: "Calls lost from the Broadcastify queue",
  broadcastify_calls_register_failure_count: "Calls that Broadcastify did not register",
  broadcastify_calls_audio_failure_count: "Broadcastify calls without audio",
};

/** Friendly display name for a metric, falling back to titleCaseMetric() for anything not in the map -- never hard-fails on an unlisted metric. */
export function friendlyMetricLabel(metric: string): string {
  return FRIENDLY_METRIC_LABELS[metric] ?? titleCaseMetric(metric);
}
