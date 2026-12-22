/** Help text for the Statistics and Hardware pages, in ASD-STE100. Based on RTLSDR-Airband's wiki and its statistics HELP text. */

export const SNR_CHART_TOOLTIP =
  "The signal level of the channel and the level that opens the squelch. When the signal is above the squelch level, you hear the channel. Automatic squelch is approximately 10 dB above the noise.";

export const SQUELCH_OPENS_TOOLTIP = "The number of times that the squelch opened since the last restart.";

export const SQUELCH_FLAPS_TOOLTIP =
  "The number of times that the squelch opened and closed quickly. If this value is high, the signal is near the squelch level.";

export const CTCSS_TOOLTIP = "The number of checks that found the CTCSS tone. Without the tone, the squelch stays closed.";

const DEVICE_METRIC_TOOLTIPS: Record<string, string> = {
  buffer_overflow_count: "The number of times that rtl_airband was too slow and lost samples. If this value increases, the computer does not have sufficient CPU.",
  output_overrun_count: "The number of times that an output was too slow and lost audio.",
  input_overrun_count: "The number of times that a mixer input was too slow and lost audio.",
  buffer_underrun_count:
    "The number of times that rtl_airband waited for data from the SDR. It is normal that this value increases. If it stops while the buffer overflows increase, the computer does not have sufficient CPU.",
  process_cpu_seconds_total: "The CPU time that this instance used since the last restart.",
  icecast_disconnect_count: "The number of times that this output lost its connection to the Icecast server.",
  icecast_backlog_exceeded_count: "The number of disconnections because the network or the Icecast server was too slow.",
  icecast_tx_tag_update_count: "The number of stream titles that the Icecast server accepted. Before fork v7.4.1, scan frequency titles are not in this number.",
  icecast_metadata_failure_count: "The number of stream titles that the Icecast server did not accept. This has no effect on the audio.",
  icecast_metadata_superseded_count: "The number of stream titles that a newer title replaced before rtl_airband sent them. This is not a problem.",
  lame_encode_failure_count: "The number of times that the MP3 encoder failed for this output.",
  file_write_failure_count: "The number of times that rtl_airband could not write the file. After a failure, the output stops. This value must stay at 0.",
  udp_stream_dropped_packet_count: "The number of packets that were too large to send.",
  pulse_underflow_count: "The number of times that PulseAudio had no audio to play. This is normal when the squelch closes.",
  pulse_overflow_count: "The number of times that PulseAudio was too slow to play the audio.",
  pulse_disconnect_count: "The number of times that this output lost its connection to PulseAudio.",
  rdio_scanner_queue_drop_count: "The number of recordings that rtl_airband did not upload because the queue was full. All rdio-scanner outputs of this instance use the same queue.",
  rdio_scanner_upload_failure_count: "The number of uploads that failed after all the tries. This includes all rdio-scanner outputs of this instance.",
  centerfreq_retune_failure_count:
    "The number of times that the SDR did not accept a new frequency. The SDR continues to operate. If this value increases, examine the SDR and its USB connection.",
  device_ppm_correction: "The frequency correction that the SDR uses now. Automatic correction can change it.",
  device_auto_ppm_residual_ppm: "The frequency error that stays after the correction. If this value is near 0, the correction is good.",
  device_auto_ppm_adjustment_count:
    "The number of times that automatic correction changed the correction since the last restart. Some changes are normal while the SDR becomes warm.",
  channel_split_tx_dropped_counter: "The number of recordings that rtl_airband deleted because they were too short. The setting for the shortest recording controls this.",
};

export function deviceMetricTooltip(metric: string): string | undefined {
  return DEVICE_METRIC_TOOLTIPS[metric];
}

/** Tooltips for the Hardware page's per-SDR readings. */
export const HARDWARE_TOOLTIPS = {
  headroom:
    "The difference between the strongest signal and the maximum level of the SDR. Near 0 dB, strong signals become distorted. The gain advice uses the last 5 minutes and keeps approximately 6 dB of headroom. Increase the gain in small steps.",
  noiseFloor: "The median noise level of the channels. If you increase the gain and only the noise increases, the gain is too high.",
  centerSpan: "The center and the width of the SDR window. All channels of this SDR must be in the window.",
  gain: "The gain that the tuner uses. An RTL-SDR uses its nearest available step. Without live data, this is the value from the config.",
  freqError:
    "The difference between the received frequencies and the configured frequencies. It is the median of the channels that had a transmission. If the page suggests a correction, set that value. Do not add it to the current value.",
  dropped: "The number of times that rtl_airband was too slow and lost samples. If this value increases, the computer does not have sufficient CPU or USB capacity.",
  autoPpm:
    "rtl_airband measures the frequency error during transmissions and adjusts the correction in small steps. It does not save the new value, so save it to the config. If the error increases after two steps, automatic correction stops until the next restart.",
  clipped: "The number of samples at the maximum level of the SDR. If this value increases continuously, decrease the gain.",
} as const;
