//! Device-level checks: capture window, FFT bins, scan-mode structure,
//! per-type requirements, and the disable cascade.

use std::collections::HashMap;

use airband_config::domain::{Channel, Device, RtlAirbandConfig};
use airband_config::labels::label;

use crate::constants::*;
use crate::types::Issues;
use crate::view::{ChannelView, is_scan_device, js};

/// A non-scan device's centerfreq and the half-width of its usable capture
/// window. None for a scan-mode device (it retunes per frequency) or one
/// without a centerfreq.
fn window(device: &Device) -> Option<(f64, f64)> {
    let centerfreq = device.centerfreq?;
    if is_scan_device(device) {
        return None;
    }
    let sample_rate = device.sample_rate.unwrap_or(DEFAULT_SAMPLE_RATE_HZ);
    Some((centerfreq, (sample_rate / 2.0) * SOFT_BW_THRESHOLD))
}

/// The usable capture window (low, high Hz) frequency_window checks a
/// device's channels against; see `window`.
pub fn usable_window_hz(device: &Device) -> Option<(f64, f64)> {
    window(device).map(|(centerfreq, bw_limit)| (centerfreq - bw_limit, centerfreq + bw_limit))
}

/// Warns (RTLSDR-Airband itself only logs a warning) when a channel sits
/// outside the SDR's usable capture bandwidth around its device's
/// centerfreq. Not applicable to scan-mode devices, which retune per frequency.
pub fn frequency_window(config: &RtlAirbandConfig, issues: &mut Issues) {
    for (di, device) in config.devices.iter().enumerate() {
        let Some((centerfreq, bw_limit)) = window(device) else { continue };
        for (ci, channel) in device.channels.iter().enumerate() {
            let Some(freq) = channel.freq() else { continue };
            if (freq - centerfreq).abs() < bw_limit {
                continue;
            }
            issues.warning(
                "frequency-out-of-window",
                format!("$.devices[{di}].channels[{ci}]"),
                format!(
                    "The channel frequency {} Hz is not in the SDR window. The window is from {} to {} Hz, with its center at {} Hz.",
                    js(freq),
                    js(centerfreq - bw_limit),
                    js(centerfreq + bw_limit),
                    js(centerfreq)
                ),
            );
        }
    }
}

/// Errors when two channels on one device with *different* frequencies
/// quantize to the same FFT bin; RTLSDR-Airband doesn't detect this and the
/// second channel silently demodulates the wrong audio. Identical
/// frequencies are the legitimate multi-CTCSS pattern and never flagged.
pub fn bin_collisions(config: &RtlAirbandConfig, issues: &mut Issues) {
    let fft_size = config.fft_size.unwrap_or(DEFAULT_FFT_SIZE);
    for (di, device) in config.devices.iter().enumerate() {
        let Some(centerfreq) = device.centerfreq else { continue };
        if is_scan_device(device) {
            continue;
        }
        let sample_rate = device.sample_rate.unwrap_or(DEFAULT_SAMPLE_RATE_HZ);
        let bin_width_hz = sample_rate / fft_size;
        // bin -> (freq, index of the first channel seen at that freq), in insertion order
        let mut anchors: HashMap<u64, Vec<(f64, usize)>> = HashMap::new();
        for (ci, channel) in device.channels.iter().enumerate() {
            let Some(freq) = channel.freq() else { continue };
            let bin = compute_bin(freq, centerfreq, sample_rate, fft_size);
            let for_bin = anchors.entry(bin.to_bits()).or_default();
            if for_bin.iter().any(|(f, _)| *f == freq) {
                continue;
            }
            if let Some((anchor_freq, anchor_ci)) = for_bin.first() {
                issues.error(
                    "fft-bin-collision",
                    format!("$.devices[{di}].channels[{ci}]"),
                    format!(
                        "{} Hz and {} Hz (channel {}) are in the same FFT bin. Only one of these channels can have the correct audio. The bin is number {} and its width is {} Hz.",
                        js(freq),
                        js(*anchor_freq),
                        anchor_ci + 1,
                        js(bin),
                        js(bin_width_hz)
                    ),
                );
            }
            for_bin.push((freq, ci));
        }
    }
}

/// Scan-mode structure: a scan device has exactly one `freqs` channel, a
/// non-scan device has none, and per-frequency lists cover every frequency.
pub fn scan_mode(config: &RtlAirbandConfig, issues: &mut Issues) {
    for (di, device) in config.devices.iter().enumerate() {
        let device_path = format!("$.devices[{di}]");
        let scan_channel_count = device.channels.iter().filter(|c| c.is_scan()).count();

        if is_scan_device(device) {
            if device.channels.len() != 1 {
                issues.error(
                    "scan-mode-single-channel",
                    &device_path,
                    format!(
                        "This device is in scan mode and has {} channels. In scan mode, a device must have one channel.",
                        device.channels.len()
                    ),
                );
            }
            if scan_channel_count != device.channels.len() {
                issues.error(
                    "scan-mode-channel-shape-mismatch",
                    &device_path,
                    "This device is in scan mode, but its channel does not have a list of frequencies.",
                );
            }
        } else if scan_channel_count > 0 {
            issues.error(
                "scan-mode-channel-shape-mismatch",
                &device_path,
                "This device has a scan channel, but the device is not in scan mode.",
            );
        }

        for (ci, channel) in device.channels.iter().enumerate() {
            let Channel::Scan(c) = channel else { continue };
            let channel_path = format!("{device_path}.channels[{ci}]");
            let freq_count = c.freqs.len();
            if freq_count == 0 {
                issues.error(
                    "scan-freqs-empty",
                    format!("{channel_path}.freqs"),
                    "This scan channel has no frequencies. Add one or more.",
                );
            }
            let list_len = |v: &Option<airband_config::domain::NumberOrList>| match v {
                Some(airband_config::domain::NumberOrList::Many(ns)) => Some(ns.len()),
                _ => None,
            };
            let lists: [(&str, Option<usize>); 9] = [
                ("labels", c.labels.as_ref().map(Vec::len)),
                ("modulations", c.modulations.as_ref().map(Vec::len)),
                ("ampfactor", list_len(&c.ampfactor)),
                ("ctcss", list_len(&c.ctcss)),
                ("notch", list_len(&c.notch)),
                ("notch_q", list_len(&c.notch_q)),
                ("bandwidth", list_len(&c.bandwidth)),
                ("squelch_threshold", list_len(&c.squelch_threshold)),
                ("squelch_snr_threshold", list_len(&c.squelch_snr_threshold)),
            ];
            for (field, len) in lists {
                let Some(len) = len else { continue };
                let path = format!("{channel_path}.{field}");
                if len < freq_count {
                    issues.error(
                        "scan-list-too-short",
                        path,
                        format!("The number of values in {} is {len}, but the number of frequencies is {freq_count}. Each frequency must have a value.", label(field)),
                    );
                } else if len > freq_count {
                    issues.warning(
                        "scan-list-too-long",
                        path,
                        format!("The number of values in {} is {len}, but the number of frequencies is {freq_count}. rtl_airband ignores the extra values.", label(field)),
                    );
                }
            }
        }
    }
}

const KNOWN_DEVICE_TYPES: [&str; 3] = ["rtlsdr", "mirisdr", "soapysdr"];

/// Per-type/mode requiredness and RTLSDR-Airband's device startup checks.
/// The fork's upper bound for an explicit rtlsdr `buffer_size` (16 MiB,
/// `RTLSDR_MAX_USB_BUF_LEN` in src/input-common.h, fork v7.2.0).
const RTLSDR_MAX_USB_BUF_LEN: f64 = 16_777_216.0;

pub fn device_requirements(config: &RtlAirbandConfig, issues: &mut Issues) {
    for (di, device) in config.devices.iter().enumerate() {
        let path = format!("$.devices[{di}]");
        let ty = device.device_type.as_str();
        let (is_soapy, is_rtl, is_miri) = (ty == "soapysdr", ty == "rtlsdr", ty == "mirisdr");

        if !KNOWN_DEVICE_TYPES.contains(&ty) {
            issues.error(
                "device-type-unsupported",
                &path,
                format!("Device type \"{ty}\" is not valid. Use one of these: {}.", KNOWN_DEVICE_TYPES.join(", ")),
            );
        }
        if !is_soapy && device.gain.is_none() {
            issues.error(
                "device-gain-required",
                &path,
                format!("This device has no gain. A device of type {ty} must have a gain value."),
            );
        }
        if is_soapy && device.device_string.is_none() {
            issues.error(
                "device-string-required",
                &path,
                "This device has no device string. A device of type soapysdr must have one.",
            );
        }
        if !is_scan_device(device) && device.centerfreq.is_none() {
            issues.error(
                "device-centerfreq-required",
                &path,
                "This device has no center frequency. In multichannel mode, a device must have one.",
            );
        }
        if (is_rtl || is_miri) && device.serial.is_none() && device.index.is_none() {
            issues.error(
                "device-serial-or-index-required",
                &path,
                format!("This device has no serial number and no index. A device of type {ty} must have one of them."),
            );
        }

        let sample_rate = device.sample_rate.unwrap_or(DEFAULT_SAMPLE_RATE_HZ);
        if sample_rate <= MIN_SAMPLE_RATE_HZ {
            issues.error(
                "device-sample-rate-too-low",
                &path,
                format!("Sample rate is {} Hz. It must be more than {} Hz.", js(sample_rate), js(MIN_SAMPLE_RATE_HZ)),
            );
        }
        let (dead_min, dead_max) = RTLSDR_SAMPLE_RATE_DEAD_ZONE;
        if is_rtl && sample_rate >= dead_min && sample_rate <= dead_max {
            issues.error(
                "device-sample-rate-unsupported",
                &path,
                format!(
                    "Sample rate is {} Hz. It must be from 225001 to 300000 Hz, or from 900001 to 3200000 Hz.",
                    js(sample_rate)
                ),
            );
        }
        if let Some(b) = device.buffers
            && is_rtl
            && b <= 0.0
        {
            issues.error("device-buffers-invalid", &path, format!("Buffers is {}. It must be 1 or more.", js(b)));
        }
        if let Some(b) = device.buffer_size
            && is_rtl
            && !(b > 0.0 && b % 512.0 == 0.0 && b <= RTLSDR_MAX_USB_BUF_LEN)
        {
            issues.error(
                "device-buffer-size-invalid",
                &path,
                format!(
                    "USB transfer size is {} bytes. It must be a multiple of 512, from 512 to {}.",
                    js(b),
                    js(RTLSDR_MAX_USB_BUF_LEN)
                ),
            );
        }
        if let Some(b) = device.num_buffers
            && is_miri
            && b <= 0.0
        {
            issues.error("device-num-buffers-invalid", &path, format!("Buffers is {}. It must be 1 or more.", js(b)));
        }
        if let Some(r) = device.reserve_channels
            && r < 0.0
        {
            issues.error(
                "device-reserve-channels-negative",
                &path,
                format!("Reserve channels is {}. It must be 0 or more.", js(r)),
            );
        }
        if let Some(r) = device.reserve_channels
            && is_scan_device(device)
            && r != 0.0
        {
            issues.error(
                "device-reserve-channels-scan-unsupported",
                &path,
                "A device in scan mode cannot have reserve channels.",
            );
        }
        if let Some(bw) = device.bandwidth
            && is_rtl
            && bw < 0.0
        {
            issues.error(
                "device-bandwidth-negative",
                &path,
                format!("Tuner bandwidth is {} Hz. It must be 0 or more. 0 is automatic.", js(bw)),
            );
        }
    }
}

/// RTLSDR-Airband needs at least one active device, each active device an
/// active channel, each active channel an active output, and each active
/// mixer an active output.
pub fn disable_cascade(config: &RtlAirbandConfig, issues: &mut Issues) {
    let mut active_devices = 0;
    for (di, device) in config.devices.iter().enumerate() {
        if device.disable == Some(true) {
            continue;
        }
        active_devices += 1;
        let device_path = format!("$.devices[{di}]");
        let mut active_channels = 0;
        for (ci, channel) in device.channels.iter().enumerate() {
            if channel.disable() == Some(true) {
                continue;
            }
            active_channels += 1;
            if channel.outputs().iter().all(|o| o.disable() == Some(true)) {
                issues.error(
                    "no-active-outputs",
                    format!("{device_path}.channels[{ci}]"),
                    "This channel has no output that is on. It must have one or more.",
                );
            }
        }
        if active_channels == 0 {
            issues.error(
                "no-active-channels",
                &device_path,
                "This device has no channel that is on. It must have one or more.",
            );
        }
    }
    if active_devices == 0 {
        issues.error("no-active-devices", "$", "This instance has no device that is on. It must have one or more.");
    }
    for (mi, mixer) in config.mixers.iter().flatten().enumerate() {
        if mixer.disable == Some(true) {
            continue;
        }
        if mixer.outputs.iter().all(|o| o.disable() == Some(true)) {
            issues.error(
                "no-active-mixer-outputs",
                format!("$.mixers[{mi}]"),
                "This mixer has no output that is on. It must have one or more.",
            );
        }
    }
}
