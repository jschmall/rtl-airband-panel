//! Fix guidance for every validation issue code, shown next to the issue
//! in the editor: `summary` as a tooltip, `detail` when the user expands it.
//! The issue's own message carries the specifics (which values, which bin);
//! these say what it means and how to correct it, in ASD-STE100 with the
//! panel's own labels. A test keeps this table in
//! step with the codes the checks emit, and exports it to the frontend.

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct IssueHint {
    pub code: &'static str,
    /// One sentence: the fix.
    pub summary: &'static str,
    /// Why it matters and how to fix it, in a few sentences.
    pub detail: &'static str,
}

const fn h(code: &'static str, summary: &'static str, detail: &'static str) -> IssueHint {
    IssueHint { code, summary, detail }
}

/// Looks up the hint for an issue code.
pub fn issue_hint(code: &str) -> Option<&'static IssueHint> {
    ISSUE_HINTS.iter().find(|hint| hint.code == code)
}

pub const ISSUE_HINTS: &[IssueHint] = &[
    // --- Top-level settings ---
    h(
        "fft-size-invalid",
        "Set FFT size to a power of two from 256 to 8192, for example 1024. Or clear the field to use 512.",
        "rtl_airband cannot start with a different value. A larger value makes the FFT bins narrower, which helps when channels are near each other. It also uses more CPU.",
    ),
    h(
        "shout-metadata-delay-out-of-range",
        "Set Stream title delay to a whole number from 0 to 32. Or clear the field to use 3.",
        "rtl_airband cannot start with a value that is not in this range.",
    ),
    h(
        "fm-demod-invalid",
        "Set FM demodulator to Default or to atan2.",
        "The value must be fast_atan2, atan2 or quadri, in lowercase letters. The default is fast_atan2. quadri distorts weak signals, so atan2 is a better selection.",
    ),
    h(
        "stats-http-address-and-port-must-be-set-together",
        "Set the statistics HTTP address and the statistics HTTP port. Or clear the two fields.",
        "rtl_airband cannot start with only one of them. Use the address 127.0.0.1 for this computer only, or 0.0.0.0 for all networks. Also set the statistics file.",
    ),
    h(
        "stats-http-port-out-of-range",
        "Use a port from 1 to 65535 that no other program uses.",
        "Ports below 1024 usually need root. Because instances usually do not run as root, use port 1024 or higher.",
    ),
    h(
        "control-socket-path-empty",
        "Enter a path for the control socket, for example /run/rtl_airband/<instance>.sock. Or clear the field.",
        "The panel uses this socket to make changes without a restart. Each instance must have its own path. The service user must be able to write to the directory.",
    ),
    h(
        "stats-update-interval-non-positive",
        "Set stats_update_interval to more than 0 seconds. Or remove it to use the default.",
        "This setting is the time between updates of the statistics file. rtl_airband cannot start if the value is 0 or less.",
    ),
    h(
        "split-file-times-invalid",
        "Correct split_min_file_time, split_max_file_time or split_max_idle_time in the .conf file.",
        "These settings control the shortest file, the longest file, and the silence that ends a file. A value on an output replaces the value for the instance. rtl_airband cannot start if the values do not agree.",
    ),
    h(
        "split-tx-drop-invalid",
        "Set Shortest recording to keep to 0, or to a value that is less than split_max_file_time.",
        "rtl_airband deletes recordings that are shorter than this value. 0 keeps all recordings. The default for split_max_file_time is 3600 seconds. rtl_airband cannot start if this value is not correct.",
    ),
    h(
        "unknown-setting-preserved",
        "Make sure that the name of the setting is correct. If it is correct, no change is necessary.",
        "The panel writes this setting back without a change. If the name is incorrect, rtl_airband can ignore it or fail to start. To change this setting, edit the .conf file.",
    ),
    h(
        "needs-fork-feature",
        "Use the rtl_airband version that comes with the panel. Or remove the setting.",
        "New instances use the version that comes with the panel. An older instance continues to use the version in its systemd unit. With a mixer_remote output, an rtl_airband version without this function cannot start.",
    ),
    // --- Devices ---
    h(
        "device-type-unsupported",
        "Set the device type to rtlsdr or soapysdr.",
        "Most USB receivers are rtlsdr. Use soapysdr for other receivers, for example Airspy, HackRF or SDRplay. The rtl_airband version that comes with the panel does not include SoapySDR, so you must build one that does. mirisdr works only with fork versions before v7.1.0.",
    ),
    h(
        "device-gain-required",
        "Set a gain for this device. Start with approximately 25 dB.",
        "Only soapysdr devices can control the gain automatically. If strong signals increase the noise on all channels, decrease the gain.",
    ),
    h(
        "device-string-required",
        "Enter a device string, for example driver=airspy.",
        "SoapySDR uses this string to find the SDR. To see the available strings, run SoapySDRUtil --find on this computer.",
    ),
    h(
        "device-centerfreq-required",
        "Set Center frequency near the middle of the channels of this device. Or set the mode to scan.",
        "In multichannel mode, the SDR stays on one center frequency. Each channel must be less than 45% of the sample rate away from it.",
    ),
    h(
        "device-serial-or-index-required",
        "Set the serial number of the SDR. If it has none, set the index.",
        "A serial number stays the same after a restart, but an index can change. To see the serial numbers, run rtl_test. If two SDRs have the same serial number, change one with rtl_eeprom -s.",
    ),
    h(
        "device-sample-rate-too-low",
        "Set Sample rate from 1024000 to 2560000 Hz. Or select the default, 2560000 Hz.",
        "The sample rate must be more than the audio rate of 16000 Hz. The sample rate is also the width of the SDR window.",
    ),
    h(
        "device-sample-rate-unsupported",
        "Select a different sample rate. 2400000 and 2560000 Hz are safe values.",
        "An rtlsdr device cannot operate between 300001 and 900000 Hz. Above approximately 2560000 Hz, many devices lose samples.",
    ),
    h(
        "device-buffers-invalid",
        "Set Buffers to 1 or more. Or clear the field to use the default.",
        "This is the number of USB buffers. If the field is empty, fork v7.2.0 and newer calculate the number. Older versions use 10.",
    ),
    h(
        "device-buffer-size-invalid",
        "Use a multiple of 512 that is not more than 16777216. Or clear the field.",
        "rtl_airband cannot start with a different value. If the field is empty, fork v7.2.0 and newer calculate the size from the sample rate. For the size that older versions use, set 320000 and set Buffers to 10.",
    ),
    h(
        "device-num-buffers-invalid",
        "Set Buffers to 1 or more. Or clear the field to use 10.",
        "A mirisdr device must have one buffer or more. mirisdr works only with fork versions before v7.1.0.",
    ),
    h(
        "device-driver-not-built",
        "Change the device type, set the device to Off, or use an rtl_airband version that has this driver.",
        "The rtl_airband version that comes with the panel has only the rtlsdr driver. For soapysdr, build rtl_airband with SoapySDR. For mirisdr, use a fork version before v7.1.0.",
    ),
    h(
        "auto-ppm-settings-ignored",
        "Set Automatic correction to On or Standby. Or remove its other settings.",
        "rtl_airband reads the other settings only when Automatic correction is On or Standby.",
    ),
    h(
        "auto-ppm-driver-unsupported",
        "Set Automatic correction to Off for this device.",
        "Only the rtlsdr driver can change the correction during operation. With other device types, rtl_airband cannot start if this is On or Standby.",
    ),
    h(
        "auto-ppm-param-out-of-range",
        "Use a whole number in the range that the message shows. Or clear the field to use the default.",
        "rtl_airband cannot start with a value that is not in the range. The defaults are: interval 30 s, maximum correction 100 ppm, maximum step 5 ppm, minimum channels 1, error to ignore 100 Hz.",
    ),
    h(
        "auto-ppm-min-voters-scan",
        "Set Minimum channels in agreement to 1. Or clear the field.",
        "A scan device receives one frequency at a time, so two channels cannot agree. rtl_airband cannot start with a higher value.",
    ),
    h(
        "auto-ppm-min-voters-over-capacity",
        "Decrease Minimum channels in agreement. Or increase the number of channels or reserve channels.",
        "This number of channels can never agree, because the device does not have them. Reserve channels are included in the total. rtl_airband cannot start with this value.",
    ),
    h(
        "auto-ppm-too-few-voting-channels",
        "Select Use for automatic correction in more channels. Or decrease Minimum channels in agreement.",
        "Automatic correction does not use a channel if that setting is clear. If too few channels remain, the correction cannot change. If there are also too few reserve channels, rtl_airband cannot start.",
    ),
    h(
        "ppm-reference-scan",
        "Remove ppm_reference from the .conf file.",
        "A scan device has only one channel, so this setting has no use there. To stop the correction, set Automatic correction to Off.",
    ),
    h(
        "auto-ppm-correction-outside-limit",
        "Decrease Correction. Or increase Maximum correction, to not more than 100 ppm.",
        "Automatic correction starts from the value of Correction. rtl_airband cannot start if that value is more than the maximum.",
    ),
    h(
        "device-reserve-channels-negative",
        "Set Reserve channels to 0 or more. Or clear the field.",
        "Reserve channels are empty positions. With these, you can add channels later without a restart.",
    ),
    h(
        "device-reserve-channels-scan-unsupported",
        "Set Reserve channels to 0. Or clear the field.",
        "A scan device always has one channel. To scan more frequencies, add them to the list of that channel.",
    ),
    h(
        "device-bandwidth-negative",
        "Set Tuner bandwidth to 0 or more. Or clear the field for automatic.",
        "This is the width of the tuner filter. Automatic is correct for most installations. A narrower filter can remove a strong signal that is near your channels.",
    ),
    h(
        "frequency-out-of-window",
        "Move Center frequency nearer to the middle of the channels. Or move this channel to a different device.",
        "This channel can be weak or silent. An SDR receives approximately 45% of its sample rate on each side of the center frequency. With the default sample rate, this is 1.152 MHz. If the channels are too far apart, use more than one SDR, or use scan mode.",
    ),
    h(
        "fft-bin-collision",
        "Increase FFT size. Or make a small change to Center frequency.",
        "rtl_airband finds each channel by its FFT bin. If two frequencies use the same bin, the two channels get the same audio. rtl_airband does not find this problem, so the panel does not let you save it. If you double FFT size, each bin has half the width.",
    ),
    h(
        "scan-mode-single-channel",
        "Put all frequencies in one scan channel. Or set the mode to multichannel.",
        "In scan mode, the SDR moves from frequency to frequency. It has one channel, and that channel has the list of all frequencies.",
    ),
    h(
        "scan-mode-channel-shape-mismatch",
        "Change the device mode. Or remove the channel and add it again.",
        "A scan channel has a list of frequencies. A multichannel channel has one frequency. rtl_airband cannot start if the channels do not agree with the mode.",
    ),
    h(
        "scan-freqs-empty",
        "Add one or more frequencies to this scan channel.",
        "Without a frequency, rtl_airband cannot start.",
    ),
    h(
        "scan-list-too-short",
        "Add a value for each frequency, in the same sequence as the frequencies. Or use one value for all.",
        "rtl_airband uses the position in the list to find the value for each frequency. It cannot start if a list is shorter than the list of frequencies.",
    ),
    h(
        "scan-list-too-long",
        "Remove the extra values.",
        "This can occur when you remove a frequency but not its value. Make sure that the other values are in the same sequence as the frequencies.",
    ),
    h(
        "no-active-outputs",
        "Add an output, set one to On, or set the channel to Off.",
        "rtl_airband cannot start if a channel that is on has no output.",
    ),
    h(
        "no-active-channels",
        "Add a channel, set one to On, or set the device to Off.",
        "rtl_airband cannot start if a device that is on has no channel.",
    ),
    h(
        "no-active-devices",
        "Add a device, or set one to On.",
        "rtl_airband cannot start without a device. To stop the full instance, stop its service.",
    ),
    h(
        "no-active-mixer-outputs",
        "Add an output, set one to On, or set the mixer to Off.",
        "rtl_airband cannot start if a mixer that is on has no output. If you set the mixer to Off, also remove the channel outputs that use it.",
    ),
    // --- Channels ---
    h(
        "ctcss-non-positive",
        "Enter the CTCSS tone in Hz, for example 100.0. Or clear the field.",
        "For one frequency in a scan list, 0 is correct and stops CTCSS for that frequency.",
    ),
    h(
        "ctcss-near-standard-tone",
        "Use the standard tone that the message shows.",
        "A small error in the tone can keep the squelch closed. The standard tones are from 67.0 to 254.1 Hz.",
    ),
    h(
        "lowpass-below-highpass",
        "Increase the low-pass filter, or decrease the high-pass filter. 0 stops a filter.",
        "The high-pass filter removes audio below its frequency. The low-pass filter removes audio above its frequency. The defaults, 100 and 2500 Hz, are correct for speech. rtl_airband cannot start with these values.",
    ),
    h(
        "modulation-unrecognized",
        "Set Modulation to am or nfm. Or clear the field to use am.",
        "Aircraft radio uses AM. Most land and marine radio uses NFM. rtl_airband cannot start with a different value.",
    ),
    h(
        "ampfactor-negative",
        "Set Ampfactor to 0 or more. Or clear the field to use 1.0.",
        "Ampfactor changes the volume of the channel. 2.0 is two times the volume, and 0.5 is half the volume.",
    ),
    h(
        "squelch-threshold-positive",
        "Use a value below 0, for example -40. Or use 0 for automatic squelch.",
        "0 dBFS is the strongest signal that the SDR can measure. A signal cannot be stronger than that, so the squelch cannot open.",
    ),
    h(
        "squelch-snr-threshold-invalid",
        "Use 0 or more, for example 9.0. Or use -1 for the automatic value.",
        "The squelch opens when the signal is this number of dB above the noise. 0 keeps the squelch open.",
    ),
    h(
        "squelch-threshold-and-snr-threshold-both-set",
        "Clear Squelch level or Squelch SNR.",
        "Squelch level is a constant signal level. Squelch SNR is a distance above the noise. rtl_airband uses only one of them. If the noise changes frequently, use Squelch SNR.",
    ),
    h(
        "squelch-deprecated",
        "Set Squelch level or Squelch SNR. Then remove squelch from the .conf file.",
        "The old setting has a different scale. Because rtl_airband ignores it, this channel uses automatic squelch.",
    ),
    h(
        "notch-q-non-positive",
        "Set Notch filter Q to more than 0. Or clear the field to use 10.0.",
        "A higher value removes a narrower part of the audio.",
    ),
    h(
        "enabled-false-with-disable",
        "No change is necessary.",
        "Off removes the item from rtl_airband until the next restart. Standby keeps the item but makes it silent, and you can set it to On without a restart.",
    ),
    // --- Outputs ---
    h(
        "file-output-continuous-and-split-on-transmission",
        "Clear Send audio continuously or New file for each transmission.",
        "A continuous recording includes the silence. To make the two types of recording, add a second file output.",
    ),
    h(
        "split-settings-ignored-without-split-on-transmission",
        "Select New file for each transmission. Or remove these settings.",
        "These settings control only the files that rtl_airband makes for each transmission.",
    ),
    h(
        "send-tx-tags-not-supported-on-scan-mode",
        "Clear Show the channel label as the title. Then select Show the scan frequency as the title.",
        "The frequency of a scan channel changes. The scan frequency title changes with it.",
    ),
    h(
        "tx-tag-idle-text-needs-send-tx-tags",
        "Select Show the channel label as the title. Or clear Title between transmissions.",
        "Title between transmissions replaces the channel label when there is no transmission.",
    ),
    h(
        "rdio-scanner-requires-split-on-transmission",
        "Select New file for each transmission. Or clear Upload to rdio-scanner.",
        "rdio-scanner gets one recording for each call. Without this setting, there is no file for each call.",
    ),
    h(
        "rdio-scanner-not-supported-on-scan-mode",
        "Clear Upload to rdio-scanner. To upload these frequencies, use a multichannel device.",
        "All calls from a scan channel would have the same talkgroup ID. Give each frequency its own channel.",
    ),
    h(
        "rdio-scanner-invalid-timeout",
        "Set Timeout to more than 0 ms. Or clear the field to use 5000.",
        "With 0, an upload never stops. If the server does not reply, all other uploads must wait.",
    ),
    h(
        "rdio-scanner-invalid-max-retries",
        "Set Maximum number of retries to 0 or more. Or clear the field to use 2.",
        "This is the number of times that rtl_airband tries again after an upload fails. With 0, it tries only one time.",
    ),
    h(
        "rdio-scanner-invalid-queue-depth",
        "Set rdio-scanner queue size to 1 or more. Or clear the field to use 64.",
        "This is the number of recordings that can wait. When the queue is full, rtl_airband discards new recordings.",
    ),
    h(
        "broadcastify-calls-scan-mode",
        "Remove the output. To upload these frequencies, use a multichannel device.",
        "Broadcastify Calls gets each frequency on its own slot. Give each frequency its own channel.",
    ),
    h(
        "broadcastify-calls-mixer",
        "Remove the output from the mixer. Then add it to each channel.",
        "Broadcastify Calls gets each frequency on its own slot. A mixer contains the audio of many frequencies.",
    ),
    h(
        "broadcastify-calls-missing-value",
        "Copy the value from the page of your node on broadcastify.com.",
        "rtl_airband cannot start without the system ID, the API key and the slot. A copy of an output does not keep the API key. Type it again.",
    ),
    h(
        "broadcastify-calls-invalid-value",
        "Use a value in the permitted range. Or clear the field to use the default value.",
        "rtl_airband cannot start with this value.",
    ),
    h(
        "udp-stream-sample-rate-non-positive",
        "Set the sample rate to more than 0 Hz, for example 16000. Or clear the field.",
        "rtl_airband converts the audio to this rate. Use the rate that the receiving program needs.",
    ),
    h(
        "post-write-script-runs-arbitrary-command",
        "Make sure that the script is safe. Then hide this warning.",
        "This is a reminder, not an error. The script runs as the service user of the instance, after each recording.",
    ),
    // --- Mixers ---
    h(
        "mixer-reference-not-found",
        "Select a mixer that exists. Or add a mixer with this name.",
        "Uppercase and lowercase letters are different in mixer names. rtl_airband cannot start if the mixer does not exist.",
    ),
    h(
        "mixer-unused",
        "Add a mixer output to one or more channels. Or set the mixer to Off.",
        "A mixer without an input has no audio, and rtl_airband stops when it starts.",
    ),
    h(
        "mixer-output-rawfile-not-allowed",
        "Use a file output for this mixer.",
        "A rawfile output records the radio signal before demodulation. A mixer has only audio.",
    ),
    h(
        "mixer-output-split-on-transmission-not-allowed",
        "Clear New file for each transmission on this output.",
        "A mixer contains the audio of many channels. To get a file for each transmission, add a file output to each channel.",
    ),
    h(
        "mixer-output-split-settings-not-allowed",
        "Remove this setting from the mixer output.",
        "A mixer cannot make a new file for each transmission, so it cannot have the related settings.",
    ),
    h(
        "mixer-output-pulse-stream-name-required",
        "Enter a stream name for this PulseAudio output.",
        "On a channel, the default name is the frequency. A mixer has no frequency, so it has no default name.",
    ),
    h(
        "mixer-output-balance-out-of-range",
        "Set Balance from -1.0 (left) to 1.0 (right). 0.0 is the center.",
        "Balance is the position of this channel in the stereo audio of the mixer.",
    ),
    h(
        "mixer-reserve-inputs-negative",
        "Set Reserve inputs to 0 or more. Or clear the field.",
        "Reserve inputs are empty positions. With these, you can connect channels to this mixer later without a restart.",
    ),
    h(
        "mixer-remote-input-listen-path-empty",
        "Enter the socket path for this remote input.",
        "A remote input gets audio from a different instance on this computer. The path must be the same as the destination socket path in that instance.",
    ),
    h(
        "mixer-remote-input-stream-id-negative",
        "Set Stream ID to 0 or more.",
        "The stream ID identifies the sender. It must be the same as the stream ID in the instance that sends the audio.",
    ),
    h(
        "mixer-remote-input-balance-out-of-range",
        "Set Balance from -1.0 (left) to 1.0 (right). 0.0 is the center.",
        "Balance is the position of this input in the stereo audio of the mixer.",
    ),
    h(
        "mixer-remote-input-duplicate-stream-id",
        "Change one stream ID. Make the same change in the instance that sends the audio.",
        "All mixers in this config share each socket path. rtl_airband uses the stream ID to separate the senders.",
    ),
    h(
        "mixer-remote-output-stream-id-negative",
        "Set Stream ID to 0 or more.",
        "The stream ID must be the same as in the remote input of the instance that receives the audio.",
    ),
    // --- Number formats ---
    h("not-whole-number", "Remove the decimal part.", "rtl_airband uses only whole numbers for this setting."),
];

#[cfg(test)]
mod tests {
    use std::collections::BTreeSet;

    use super::*;

    /// Every kebab-case string literal in the checks: the issue codes they
    /// emit (passed directly, through a `CODE` const, or as an argument).
    fn emitted_codes() -> BTreeSet<String> {
        let dir = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("src/checks");
        let mut codes = BTreeSet::new();
        for entry in std::fs::read_dir(dir).unwrap() {
            let text = std::fs::read_to_string(entry.unwrap().path()).unwrap();
            for literal in text.split('"').skip(1).step_by(2) {
                let is_code = literal.contains('-')
                    && literal.split('-').all(|part| {
                        !part.is_empty() && part.chars().all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
                    });
                if is_code {
                    codes.insert(literal.to_string());
                }
            }
        }
        codes
    }

    #[test]
    fn every_emitted_code_has_exactly_one_hint() {
        let hinted: Vec<&str> = ISSUE_HINTS.iter().map(|h| h.code).collect();
        let unique: BTreeSet<&str> = hinted.iter().copied().collect();
        assert_eq!(unique.len(), hinted.len(), "duplicate codes in ISSUE_HINTS");

        let emitted = emitted_codes();
        let hinted: BTreeSet<String> = unique.into_iter().map(String::from).collect();
        let missing: Vec<_> = emitted.difference(&hinted).collect();
        let stale: Vec<_> = hinted.difference(&emitted).collect();
        assert!(missing.is_empty(), "codes with no hint: {missing:?}");
        assert!(stale.is_empty(), "hints for codes no check emits: {stale:?}");
    }

    #[test]
    fn hints_are_filled_in() {
        for hint in ISSUE_HINTS {
            assert!(!hint.summary.trim().is_empty() && !hint.detail.trim().is_empty(), "{} is blank", hint.code);
        }
        assert_eq!(issue_hint("fft-bin-collision").map(|h| h.code), Some("fft-bin-collision"));
        assert!(issue_hint("request-failed").is_none());
    }

    /// Writes the table next to the ts-rs bindings, keyed by code.
    #[test]
    fn export_typescript_issue_hints() {
        let Some(dir) = std::env::var_os("TS_RS_EXPORT_DIR") else { return };
        let q = |s: &str| serde_json::to_string(s).unwrap();
        let mut text = String::from(
            "// Generated from crates/airband-validate/src/hints.rs. Do not edit this file manually.\n\
             export interface IssueHint {\n  summary: string;\n  detail: string;\n}\n\n\
             export const ISSUE_HINTS: Readonly<Record<string, IssueHint>> = {\n",
        );
        for hint in ISSUE_HINTS {
            text.push_str(&format!(
                "  {}: {{\n    summary: {},\n    detail: {},\n  }},\n",
                q(hint.code),
                q(hint.summary),
                q(hint.detail)
            ));
        }
        text.push_str("};\n");
        let path = std::path::Path::new(&dir).join("issue-hints.ts");
        std::fs::create_dir_all(&dir).unwrap();
        std::fs::write(path, text).unwrap();
    }
}
