//! Output-level checks, across device-channel and mixer outputs.

use airband_config::domain::{Output, RtlAirbandConfig};

use crate::types::Issues;
use crate::view::{Owner, for_each_output_list, is_scan_device, js};

/// The fork's max_call_seconds when the key is absent.
const DEFAULT_MAX_CALL_SECONDS: f64 = 600.0;

/// send_tx_tags is rejected on scan-mode channels (the frequency changes at
/// runtime there; send_scan_freq_tags covers that). Mixers are exempt.
pub fn send_tx_tags(config: &RtlAirbandConfig, issues: &mut Issues) {
    for (di, device) in config.devices.iter().enumerate() {
        if !is_scan_device(device) {
            continue;
        }
        for (ci, channel) in device.channels.iter().enumerate() {
            for (oi, output) in channel.outputs().iter().enumerate() {
                if let Output::Icecast(o) = output
                    && o.send_tx_tags == Some(true)
                {
                    issues.error(
                        "send-tx-tags-not-supported-on-scan-mode",
                        format!("$.devices[{di}].channels[{ci}].outputs[{oi}]"),
                        "A scan channel cannot show the channel label as the title. Show the scan frequency as the title.",
                    );
                }
            }
        }
    }
}

/// tx_tag_idle_text only means something with send_tx_tags, and rtl_airband
/// refuses to start without it.
pub fn tx_tag_idle_text(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, _| {
        for (oi, output) in outputs.iter().enumerate() {
            if let Output::Icecast(o) = output
                && o.tx_tag_idle_text.is_some()
                && o.send_tx_tags != Some(true)
                && o.disable != Some(true)
            {
                issues.error(
                    "tx-tag-idle-text-needs-send-tx-tags",
                    format!("{prefix}.outputs[{oi}].tx_tag_idle_text"),
                    "Title between transmissions has no effect if the channel label is not the title. rtl_airband cannot start with this combination.",
                );
            }
        }
    });
}

/// rdio_scanner needs split_on_transmission, isn't allowed on scan-mode
/// channels, and has timeout/retry/queue-depth bounds.
pub fn rdio_scanner(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, owner| {
        let is_scan = matches!(owner, Owner::Channel { device, .. } if is_scan_device(device));
        for (oi, output) in outputs.iter().enumerate() {
            let Output::File(file) = output else { continue };
            let Some(rdio) = &file.rdio_scanner else { continue };
            if rdio.disable == Some(true) {
                continue;
            }
            let output_path = format!("{prefix}.outputs[{oi}]");
            if file.split_on_transmission != Some(true) {
                issues.error(
                    "rdio-scanner-requires-split-on-transmission",
                    &output_path,
                    "The rdio-scanner upload needs a new file for each transmission. That setting is off.",
                );
            }
            if is_scan {
                issues.error(
                    "rdio-scanner-not-supported-on-scan-mode",
                    &output_path,
                    "A scan channel cannot upload to rdio-scanner. The talkgroup ID cannot change with the frequency.",
                );
            }
            if let Some(t) = rdio.timeout_ms
                && t <= 0.0
            {
                issues.error(
                    "rdio-scanner-invalid-timeout",
                    format!("{output_path}.rdio_scanner.timeout_ms"),
                    "The rdio-scanner timeout must be more than 0 ms.",
                );
            }
            if let Some(r) = rdio.max_retries
                && r < 0.0
            {
                issues.error(
                    "rdio-scanner-invalid-max-retries",
                    format!("{output_path}.rdio_scanner.max_retries"),
                    "The maximum number of retries must be 0 or more.",
                );
            }
        }
    });
    if let Some(d) = config.rdio_scanner_queue_depth
        && d <= 0.0
    {
        issues.error(
            "rdio-scanner-invalid-queue-depth",
            "$.rdio_scanner_queue_depth",
            "The rdio-scanner queue size must be 1 or more.",
        );
    }
}

/// A file output can't be both continuous and split_on_transmission.
pub fn file_output_flags(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, _| {
        for (oi, output) in outputs.iter().enumerate() {
            if let Output::File(o) = output
                && o.continuous == Some(true)
                && o.split_on_transmission == Some(true)
            {
                issues.error(
                    "file-output-continuous-and-split-on-transmission",
                    format!("{prefix}.outputs[{oi}]"),
                    "This output cannot record continuously and also make a new file for each transmission. Set only one.",
                );
            }
        }
    });
}

/// A udp_stream output's sample_rate must be greater than 0.
pub fn udp_stream_sample_rate(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, _| {
        for (oi, output) in outputs.iter().enumerate() {
            if let Output::UdpStream(o) = output
                && let Some(sr) = o.sample_rate
                && sr <= 0.0
            {
                issues.error(
                    "udp-stream-sample-rate-non-positive",
                    format!("{prefix}.outputs[{oi}].sample_rate"),
                    "The sample rate of a UDP stream must be more than 0 Hz.",
                );
            }
        }
    });
}

/// post_write_script is legitimate but runs an arbitrary command after
/// every write; worth a standing reminder whenever it's present.
pub fn post_write_script(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, _| {
        for (oi, output) in outputs.iter().enumerate() {
            if let Output::File(o) = output
                && o.post_write_script.as_deref().is_some_and(|s| !s.is_empty())
            {
                issues.warning(
                    "post-write-script-runs-arbitrary-command",
                    format!("{prefix}.outputs[{oi}].post_write_script"),
                    "rtl_airband runs a script after each file. A person who can change this config can run commands on this computer.",
                );
            }
        }
    });
}

/// A mixer_remote output's stream_id must not be negative.
pub fn mixer_remote_output_stream_id(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, _| {
        for (oi, output) in outputs.iter().enumerate() {
            if let Output::MixerRemote(o) = output
                && o.stream_id < 0.0
            {
                issues.error(
                    "mixer-remote-output-stream-id-negative",
                    format!("{prefix}.outputs[{oi}]"),
                    format!("Stream ID is {}. It must be 0 or more.", js(o.stream_id)),
                );
            }
        }
    });
}

/// The startup limits of a broadcastify_calls output, as in the fork's
/// config.cpp and broadcastify_calls_config_error(). The fork skips an output
/// with `disable`, so that one is left alone.
pub fn broadcastify_calls(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_output_list(config, |prefix, outputs, owner| {
        for (oi, output) in outputs.iter().enumerate() {
            let Output::BroadcastifyCalls(o) = output else { continue };
            if o.disable == Some(true) {
                continue;
            }
            let path = format!("{prefix}.outputs[{oi}]");
            match owner {
                Owner::Channel { device, .. } if is_scan_device(device) => issues.error(
                    "broadcastify-calls-scan-mode",
                    &path,
                    "A scan channel cannot upload to Broadcastify Calls. One slot must be one frequency.",
                ),
                Owner::Channel { .. } => {}
                _ => issues.error(
                    "broadcastify-calls-mixer",
                    &path,
                    "A mixer cannot upload to Broadcastify Calls. One slot must be one frequency.",
                ),
            }

            let mut missing = |key: &str, is_missing: bool, message: &str| {
                if is_missing {
                    issues.error("broadcastify-calls-missing-value", format!("{path}.{key}"), message);
                }
            };
            missing("system_id", o.system_id <= 0.0, "The Broadcastify Calls system ID must be more than 0.");
            missing("api_key", o.api_key.is_empty(), "The Broadcastify Calls API key is empty.");
            missing("slot", o.slot <= 0.0, "The Broadcastify Calls slot must be more than 0.");

            let mut limit = |key: &str, ok: bool, message: &str| {
                if !ok {
                    issues.error("broadcastify-calls-invalid-value", format!("{path}.{key}"), message);
                }
            };
            limit("bitrate", o.bitrate.is_none_or(|b| b == 16.0 || b == 32.0), "Bit rate must be 16 or 32 kb/s.");
            limit(
                "max_idle_seconds",
                o.max_idle_seconds.is_none_or(|s| s > 0.0 && s <= 5.0),
                "Silence that ends a call must be more than 0 s and not more than 5 s.",
            );
            let max_ok = o.max_call_seconds.is_none_or(|s| (1.0..=3600.0).contains(&s));
            limit("max_call_seconds", max_ok, "Longest call must be from 1 s to 3600 s.");
            let max = o.max_call_seconds.unwrap_or(DEFAULT_MAX_CALL_SECONDS);
            limit(
                "min_call_seconds",
                o.min_call_seconds.is_none_or(|s| s >= 0.0) && (!max_ok || o.min_call_seconds.unwrap_or(0.0) < max),
                "Shortest call to send must be 0 s or more, and less than Longest call.",
            );
            limit(
                "post_timeout_ms",
                o.post_timeout_ms.is_none_or(|t| t > 0.0 && t <= 15000.0),
                "Registration timeout must be from 1 ms to 15000 ms.",
            );
            limit(
                "put_timeout_ms",
                o.put_timeout_ms.is_none_or(|t| t > 0.0 && t <= 180000.0),
                "Audio timeout must be from 1 ms to 180000 ms.",
            );
            limit(
                "endpoint",
                o.endpoint.as_ref().is_none_or(|e| e.starts_with("https://") || e.starts_with("http://")),
                "Service address must start with https:// or http://.",
            );
        }
    });
}
