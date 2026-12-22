//! Channel-level checks: CTCSS, filters, modulation, value ranges.

use airband_config::domain::{Channel, RtlAirbandConfig};

use crate::constants::STANDARD_CTCSS_TONES;
use crate::types::Issues;
use crate::view::{ChannelView, Vals, js};

fn for_each_channel(config: &RtlAirbandConfig, mut f: impl FnMut(String, &Channel)) {
    for (di, device) in config.devices.iter().enumerate() {
        for (ci, channel) in device.channels.iter().enumerate() {
            f(format!("$.devices[{di}].channels[{ci}]"), channel);
        }
    }
}

/// Flag a ctcss value this close to (but not exactly on) a standard tone as a likely typo.
const NEAR_MISS_EPSILON_HZ: f64 = 2.0;

pub fn ctcss_tones(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_channel(config, |path, channel| match channel.ctcss() {
        None => {}
        // 0.0 is the per-frequency "CTCSS disabled" sentinel in list form.
        Some(Vals::Many(values)) => {
            for (vi, v) in values.iter().enumerate() {
                ctcss_value(issues, *v, format!("{path}.ctcss[{vi}]"), *v != 0.0);
            }
        }
        Some(Vals::One(v)) => ctcss_value(issues, v, format!("{path}.ctcss"), true),
    });
}

fn ctcss_value(issues: &mut Issues, value: f64, path: String, warn_on_non_positive: bool) {
    if value <= 0.0 {
        if warn_on_non_positive {
            issues.warning(
                "ctcss-non-positive",
                path,
                format!(
                    "CTCSS is {} Hz. This is not a valid tone, so rtl_airband ignores it. All signals can open the squelch.",
                    js(value)
                ),
            );
        }
        return;
    }
    let mut nearest = STANDARD_CTCSS_TONES[0];
    for tone in STANDARD_CTCSS_TONES {
        if (tone - value).abs() < (nearest - value).abs() {
            nearest = tone;
        }
    }
    let distance = (nearest - value).abs();
    if distance > 0.0 && distance <= NEAR_MISS_EPSILON_HZ {
        issues.warning(
            "ctcss-near-standard-tone",
            path,
            format!(
                "CTCSS is {} Hz. This is near the standard tone {} Hz, but it is not the same.",
                js(value),
                js(nearest)
            ),
        );
    }
}

/// lowpass must be >= highpass when both are set (channels and mixers).
pub fn filter_cutoffs(config: &RtlAirbandConfig, issues: &mut Issues) {
    let mut check = |path: String, lowpass: Option<f64>, highpass: Option<f64>| {
        if let (Some(lp), Some(hp)) = (lowpass, highpass)
            && lp < hp
        {
            issues.error(
                "lowpass-below-highpass",
                path,
                format!(
                    "The low-pass filter ({} Hz) is below the high-pass filter ({} Hz). No audio can go through.",
                    js(lp),
                    js(hp)
                ),
            );
        }
    };
    for (di, device) in config.devices.iter().enumerate() {
        for (ci, channel) in device.channels.iter().enumerate() {
            check(format!("$.devices[{di}].channels[{ci}]"), channel.lowpass(), channel.highpass());
        }
    }
    for (mi, mixer) in config.mixers.iter().flatten().enumerate() {
        check(format!("$.mixers[{mi}]"), mixer.lowpass, mixer.highpass);
    }
}

/// RTLSDR-Airband matches modulation by prefix ("nfm"/"am"); anything else
/// is a fatal "unknown modulation".
fn is_recognized_modulation(value: &str) -> bool {
    value.starts_with("nfm") || value.starts_with("am")
}

pub fn modulation(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_channel(config, |path, channel| {
        if let Some(m) = channel.modulation()
            && !is_recognized_modulation(m)
        {
            issues.error(
                "modulation-unrecognized",
                format!("{path}.modulation"),
                format!("Modulation \"{m}\" is not valid. Use \"am\" or \"nfm\"."),
            );
        }
        if let Channel::Scan(c) = channel {
            for (mi, m) in c.modulations.iter().flatten().enumerate() {
                if !is_recognized_modulation(m) {
                    issues.error(
                        "modulation-unrecognized",
                        format!("{path}.modulations[{mi}]"),
                        format!("Modulation \"{m}\" is not valid. Use \"am\" or \"nfm\"."),
                    );
                }
            }
        }
    });
}

/// Reports one error per invalid entry of a scalar-or-list channel field.
fn scalar_or_list(
    config: &RtlAirbandConfig,
    issues: &mut Issues,
    field: &str,
    code: &str,
    get: impl Fn(&Channel) -> Option<Vals<'_>>,
    is_invalid: impl Fn(f64) -> bool,
    message: impl Fn(f64) -> String,
) {
    for_each_channel(config, |path, channel| match get(channel) {
        None => {}
        Some(Vals::Many(values)) => {
            for (vi, v) in values.iter().enumerate() {
                if is_invalid(*v) {
                    issues.error(code, format!("{path}.{field}[{vi}]"), message(*v));
                }
            }
        }
        Some(Vals::One(v)) if is_invalid(v) => issues.error(code, format!("{path}.{field}"), message(v)),
        Some(Vals::One(_)) => {}
    });
}

pub fn ampfactor(config: &RtlAirbandConfig, issues: &mut Issues) {
    scalar_or_list(
        config,
        issues,
        "ampfactor",
        "ampfactor-negative",
        |c| c.ampfactor(),
        |v| v < 0.0,
        |v| format!("Ampfactor is {}. It must be 0 or more.", js(v)),
    );
}

pub fn squelch_threshold(config: &RtlAirbandConfig, issues: &mut Issues) {
    scalar_or_list(
        config,
        issues,
        "squelch_threshold",
        "squelch-threshold-positive",
        |c| c.squelch_threshold(),
        |v| v > 0.0,
        |v| format!("Squelch level is {} dBFS. It must be 0 or less.", js(v)),
    );
}

/// >= 0, with -1 as the documented "use the default" sentinel.
pub fn squelch_snr_threshold(config: &RtlAirbandConfig, issues: &mut Issues) {
    scalar_or_list(
        config,
        issues,
        "squelch_snr_threshold",
        "squelch-snr-threshold-invalid",
        |c| c.squelch_snr_threshold(),
        |v| v < 0.0 && v != -1.0,
        |v| format!("Squelch SNR is {} dB. It must be 0 or more, or -1 for the automatic value.", js(v)),
    );
}

/// RTLSDR-Airband only warns when both are set; the panel fails closed.
pub fn squelch_mutual_exclusion(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_channel(config, |path, channel| {
        if channel.squelch_threshold().is_some() && channel.squelch_snr_threshold().is_some() {
            issues.error(
                "squelch-threshold-and-snr-threshold-both-set",
                path,
                "This channel has a squelch level and a squelch SNR. Set only one of them.",
            );
        }
    });
}

pub fn notch_q(config: &RtlAirbandConfig, issues: &mut Issues) {
    scalar_or_list(
        config,
        issues,
        "notch_q",
        "notch-q-non-positive",
        |c| c.notch_q(),
        |v| v <= 0.0,
        |v| format!("Notch filter Q is {}. It must be more than 0.", js(v)),
    );
}

/// `enabled: false` is redundant next to `disable: true` (a warning, not an error).
pub fn enabled_disable_redundant(config: &RtlAirbandConfig, issues: &mut Issues) {
    for_each_channel(config, |path, channel| {
        if channel.disable() == Some(true) && channel.enabled() == Some(false) {
            issues.warning(
                "enabled-false-with-disable",
                path,
                "This channel is off, so its standby setting has no effect.",
            );
        }
    });
    for (mi, mixer) in config.mixers.iter().flatten().enumerate() {
        if mixer.disable == Some(true) && mixer.enabled == Some(false) {
            issues.warning(
                "enabled-false-with-disable",
                format!("$.mixers[{mi}]"),
                "This mixer is off, so its standby setting has no effect.",
            );
        }
    }
}
