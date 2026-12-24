//! Settings that need the jschmall/RTLSDR-Airband fork, checked only when
//! the instance is known to run a build without them (`validate_config_for`
//! with its feature list). A stock rtl_airband ignores most of them, which
//! is a warning; the ones it refuses to start with (a `mixer_remote` output,
//! which its prefix match reads as a `mixer` output, and a
//! `broadcastify_calls` output, which it does not know) are errors.
//!
//! A fork build's Features line also lists the optional drivers compiled in
//! (`soapysdr`, and `mirisdr` until upstream v7.0.0 removed that driver), so
//! on a fork build a device whose driver isn't listed is an error: rtl_airband
//! won't start with it. Stock builds don't say, so their drivers aren't
//! checked.

use airband_config::domain::{Channel, Output, RtlAirbandConfig};

use crate::types::Issues;
use crate::view::for_each_output_list;

const CODE: &str = "needs-fork-feature";

struct Gate<'a> {
    features: &'a [String],
    issues: &'a mut Issues,
}

impl Gate<'_> {
    fn missing(&self, feature: &str) -> bool {
        !self.features.iter().any(|f| f == feature)
    }

    /// Warns, with a custom first sentence, that the setting at `path` is
    /// ignored without `feature`.
    fn ignored_needs(&mut self, feature: &str, needs: &str, path: String, consequence: &str) {
        if self.missing(feature) {
            self.issues.warning(
                CODE,
                path,
                format!("{needs} The rtl_airband version of this instance ignores it. {consequence}"),
            );
        }
    }

    /// Warns that the setting at `path` (which the UI labels) is ignored
    /// without `feature`, with what that means.
    fn ignored(&mut self, feature: &str, path: String, consequence: &str) {
        if self.missing(feature) {
            self.issues.warning(
                CODE,
                path,
                format!(
                    "This setting needs the jschmall RTLSDR-Airband fork. The rtl_airband version of this instance ignores it. {consequence}"
                ),
            );
        }
    }
}

pub fn check(config: &RtlAirbandConfig, features: &[String], issues: &mut Issues) {
    let mut g = Gate { features, issues };

    if config.control_socket_path.is_some() {
        g.ignored("control_socket", "$.control_socket_path".into(), "Each change needs a restart.");
    }
    if config.stats_http_address.is_some() {
        g.ignored("stats_http", "$.stats_http_address".into(), "The statistics are not available through HTTP.");
    }
    if config.stats_http_port.is_some() {
        g.ignored("stats_http", "$.stats_http_port".into(), "The statistics are not available through HTTP.");
    }
    if config.rdio_scanner_queue_depth.is_some() {
        g.ignored("rdio_scanner", "$.rdio_scanner_queue_depth".into(), "There are no uploads.");
    }
    if config.fm_demod.is_some() {
        g.ignored_needs(
            "fm_demod",
            "This setting needs fork v7.5.0 or newer, with NFM.",
            "$.fm_demod".into(),
            "NFM channels use the default demodulator.",
        );
    }

    let is_fork_build = !g.missing("fork");
    for (di, device) in config.devices.iter().enumerate() {
        if is_fork_build && device.disable != Some(true) {
            let ty = device.device_type.as_str();
            let missing_driver = match ty {
                "mirisdr" if g.missing("mirisdr") => Some("mirisdr"),
                "soapysdr" if g.missing("soapysdr") => Some("soapysdr"),
                _ => None,
            };
            if let Some(driver) = missing_driver {
                g.issues.error(
                    "device-driver-not-built",
                    format!("$.devices[{di}]"),
                    format!("The rtl_airband version of this instance does not have the {driver} driver. It cannot start with this device."),
                );
            }
        }
        if device.auto_ppm.is_some() {
            g.ignored_needs(
                "auto_ppm",
                "This setting needs fork v6.6.0 or newer.",
                format!("$.devices[{di}].auto_ppm"),
                "The correction does not change.",
            );
        }
        if device.auto_ppm_min_voters.is_some() {
            g.ignored_needs(
                "auto_ppm_voting",
                "This setting needs fork v7.3.0 or newer.",
                format!("$.devices[{di}].auto_ppm_min_voters"),
                "One channel can change the correction.",
            );
        }
        if device.auto_ppm_deadband_hz.is_some() {
            g.ignored_needs(
                "auto_ppm_voting",
                "This setting needs fork v7.3.0 or newer.",
                format!("$.devices[{di}].auto_ppm_deadband_hz"),
                "It ignores errors that are smaller than 0.75 ppm.",
            );
        }
        if device.buffer_size.is_some() {
            g.ignored_needs(
                "usb_chunk_sizing",
                "This setting needs fork v7.2.0 or newer.",
                format!("$.devices[{di}].buffer_size"),
                "Each USB transfer is 320000 bytes.",
            );
        }
        if device.reserve_channels.is_some() {
            g.ignored("reserve", format!("$.devices[{di}].reserve_channels"), "A new channel always needs a restart.");
        }
        for (ci, channel) in device.channels.iter().enumerate() {
            let enabled = match channel {
                Channel::Multichannel(c) => c.enabled,
                Channel::Scan(c) => c.enabled,
            };
            if matches!(channel, Channel::Multichannel(c) if c.ppm_reference == Some(false)) {
                g.ignored_needs(
                    "ppm_reference",
                    "This setting needs fork v7.8.0 or newer.",
                    format!("$.devices[{di}].channels[{ci}].ppm_reference"),
                    "Automatic correction uses this channel.",
                );
            }
            if enabled == Some(false) {
                g.ignored(
                    "control_socket",
                    format!("$.devices[{di}].channels[{ci}].enabled"),
                    "This channel is on. To stop it, set it to Off.",
                );
            }
        }
    }
    for (mi, mixer) in config.mixers.iter().flatten().enumerate() {
        if mixer.enabled == Some(false) {
            g.ignored(
                "control_socket",
                format!("$.mixers[{mi}].enabled"),
                "This mixer is on. To stop it, set it to Off.",
            );
        }
        if mixer.reserve_inputs.is_some() {
            g.ignored("reserve", format!("$.mixers[{mi}].reserve_inputs"), "A new input always needs a restart.");
        }
        if mixer.remote_inputs.as_ref().is_some_and(|r| !r.is_empty()) {
            g.ignored(
                "mixer_remote",
                format!("$.mixers[{mi}].remote_inputs"),
                "The mixer does not receive audio from other instances.",
            );
        }
    }

    for_each_output_list(config, |prefix, outputs, _| {
        for (oi, output) in outputs.iter().enumerate() {
            let path = format!("{prefix}.outputs[{oi}]");
            match output {
                Output::MixerRemote(o) if o.disable != Some(true) && g.missing("mixer_remote") => g.issues.error(
                    CODE,
                    path,
                    "A mixer_remote output needs the jschmall RTLSDR-Airband fork. The rtl_airband version of this instance cannot start with it. Remove the output or set it to Off.",
                ),
                Output::BroadcastifyCalls(o) if o.disable != Some(true) && g.missing("broadcastify_calls") => g.issues.error(
                    CODE,
                    path,
                    "The rtl_airband version of this instance does not have Broadcastify Calls. It cannot start with this output. Remove the output or set it to Off.",
                ),
                Output::File(o) => {
                    if o.rdio_scanner.is_some() {
                        g.ignored("rdio_scanner", format!("{path}.rdio_scanner"), "There are no uploads.");
                    }
                    if o.post_write_script.is_some() {
                        g.ignored("post_write_script", format!("{path}.post_write_script"), "The script does not run.");
                    }
                    if o.min_rx_seconds.is_some() {
                        g.ignored("post_write_script", format!("{path}.min_rx_seconds"), "It keeps short recordings.");
                    }
                }
                Output::Icecast(o) if o.send_tx_tags.is_some() || o.tx_tag_idle_text.is_some() => {
                    if o.send_tx_tags.is_some() {
                        g.ignored("send_tx_tags", format!("{path}.send_tx_tags"), "The stream has no title from the channel label.");
                    }
                    if o.tx_tag_idle_text.is_some() {
                        g.ignored_needs(
                            "tx_tag_idle_text",
                            "This setting needs fork v7.7.0 or newer.",
                            format!("{path}.tx_tag_idle_text"),
                            "The title is empty between transmissions.",
                        );
                    }
                }
                Output::UdpStream(o) if o.bit_depth.is_some() => {
                    g.ignored("fork", format!("{path}.bit_depth"), "The stream uses the default sample format.");
                }
                _ => {}
            }
        }
    });
}
