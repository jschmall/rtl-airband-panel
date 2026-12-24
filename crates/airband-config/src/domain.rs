//! JSON domain model for an RTLSDR-Airband instance config. Port of
//! v0.4.110's backend/parser/src/domain.ts, which documents every field in detail;
//! comments here focus on what differs or is new.
//!
//! Field names mirror the .conf keys (snake_case). `centerfreq`,
//! `sample_rate` (device), `freq`/`freqs`, and channel `bandwidth` are
//! canonicalized to integer Hz, following upstream's parse_anynum2int()
//! (a float literal is MHz, an int literal is Hz).
//!
//! New vs the TS model:
//! - `unknown_settings` on every group: settings the panel does not model
//!   are kept verbatim (as AST) and written back unchanged, instead of
//!   being silently dropped on save.
//! - RTLSDR-Airband v5.5/v6.3 fields: `stats_update_interval`, the
//!   `split_*_file_time` settings, and `split_include_transmission_start`.
//! - Fork v6.6.0+ `auto_ppm*` device settings; upstream #580 (fork v6.7.0+)
//!   `split_tx_drop_shorter_than`; fork v7.2.0+ rtlsdr `buffer_size`; fork
//!   v7.3.0+ `auto_ppm_min_voters` and `auto_ppm_deadband_hz`.

use serde::{Deserialize, Serialize};
use serde_with::skip_serializing_none;
use ts_rs::TS;

use crate::ast::Setting;

/// A field that may be a single number or one value per scanned frequency.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
#[serde(untagged)]
pub enum NumberOrList {
    One(f64),
    Many(Vec<f64>),
}

/// A field that may be a number or a string, e.g. SoapySDR `gain`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
#[serde(untagged)]
pub enum NumberOrString {
    Number(f64),
    String(String),
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct RtlAirbandConfig {
    pub multiple_demod_threads: bool,
    pub multiple_output_threads: bool,
    pub stats_filepath: String,
    pub localtime: bool,
    pub fft_size: Option<f64>,
    pub pidfile: Option<String>,
    pub log_scan_activity: Option<bool>,
    pub shout_metadata_delay: Option<f64>,
    pub tau: Option<f64>,
    /// FM demodulator for every NFM channel (fork v7.5.0): "fast_atan2", "atan2" or
    /// "quadri". Defaults to "fast_atan2". A string rather than an enum so a
    /// config with a bad value still opens, for validation to flag.
    pub fm_demod: Option<String>,
    pub stats_http_address: Option<String>,
    pub stats_http_port: Option<f64>,
    pub rdio_scanner_queue_depth: Option<f64>,
    pub control_socket_path: Option<String>,
    /// Seconds between stats_filepath rewrites; must be > 0. Defaults to 15.
    pub stats_update_interval: Option<f64>,
    /// Global default for file outputs; must be >= 1.0. Defaults to 1.0.
    pub split_min_file_time: Option<f64>,
    /// Global default for file outputs; must be > split_min_file_time. Defaults to 3600.
    pub split_max_file_time: Option<f64>,
    /// Global default for file outputs; must be > 0. Defaults to 0.5.
    pub split_max_idle_time: Option<f64>,
    /// Global default for file outputs. Defaults to false.
    pub split_include_transmission_start: Option<bool>,
    /// Global default for file outputs: split recordings shorter than this
    /// many seconds are deleted. 0 (the default) keeps them all; must be
    /// below split_max_file_time.
    pub split_tx_drop_shorter_than: Option<f64>,
    pub devices: Vec<Device>,
    pub mixers: Option<Vec<Mixer>>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "lowercase")]
pub enum DeviceMode {
    Multichannel,
    Scan,
}

impl DeviceMode {
    pub fn as_str(self) -> &'static str {
        match self {
            DeviceMode::Multichannel => "multichannel",
            DeviceMode::Scan => "scan",
        }
    }
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct Device {
    #[serde(rename = "type")]
    pub device_type: String,
    pub serial: Option<String>,
    pub index: Option<f64>,
    pub gain: Option<NumberOrString>,
    pub centerfreq: Option<f64>,
    pub sample_rate: Option<f64>,
    pub correction: Option<f64>,
    /// Fork v6.6.0+, rtlsdr only: automatic PPM correction. The key being
    /// present at all (even `false`) sets the device up for it at startup,
    /// so a later toggle can be applied live; `correction` is the start.
    pub auto_ppm: Option<bool>,
    /// Seconds between auto_ppm evaluations, int 5..=86400 (default 30).
    pub auto_ppm_interval: Option<f64>,
    /// Largest |correction| auto_ppm may set, int 1..=100 (default 100).
    pub auto_ppm_max_ppm: Option<f64>,
    /// Largest change in one adjustment, int 1..=100 (default 5).
    pub auto_ppm_max_step: Option<f64>,
    /// Fork v7.3.0+: frequencies that must agree before any step, counted
    /// after outlier rejection, int 1..=32 (default 1). Must be 1 in scan mode
    /// and at most `channels` + `reserve_channels`.
    pub auto_ppm_min_voters: Option<f64>,
    /// Fork v7.3.0+: smallest error worth correcting, in Hz at the voters'
    /// frequency, int 0..=1000 (default 100). The deadband is the larger of
    /// this and 1 ppm (0.75 before fork v7.4.0), so it only widens below
    /// 100 MHz. From fork v7.4.1, once a reading has been inside it, an error
    /// has to reach 1.25x the deadband before auto_ppm acts again.
    pub auto_ppm_deadband_hz: Option<f64>,
    /// rtlsdr tuner bandwidth, literal int Hz (no float-means-MHz shorthand).
    pub bandwidth: Option<f64>,
    pub mode: Option<DeviceMode>,
    pub reserve_channels: Option<f64>,
    pub disable: Option<bool>,
    pub tau: Option<f64>,
    pub buffers: Option<f64>,
    /// Fork v7.2.0+, rtlsdr only: USB transfer length in bytes (a positive
    /// multiple of 512, at most 16 MiB). Unset, the fork sizes each transfer
    /// to half an audio batch for the device's sample rate. Read at RX start
    /// only (reload_diff ignores it).
    pub buffer_size: Option<f64>,
    pub num_buffers: Option<f64>,
    pub device_string: Option<String>,
    pub channel: Option<f64>,
    pub antenna: Option<String>,
    pub channels: Vec<Channel>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
#[serde(untagged)]
pub enum Channel {
    Multichannel(MultichannelChannel),
    Scan(ScanChannel),
}

impl Channel {
    pub fn outputs(&self) -> &[Output] {
        match self {
            Channel::Multichannel(c) => &c.outputs,
            Channel::Scan(c) => &c.outputs,
        }
    }
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct MultichannelChannel {
    pub freq: f64,
    pub label: Option<String>,
    pub bandwidth: Option<f64>,
    pub ampfactor: Option<f64>,
    pub afc: Option<f64>,
    pub modulation: Option<String>,
    pub ctcss: Option<f64>,
    pub notch: Option<f64>,
    pub notch_q: Option<f64>,
    pub highpass: Option<f64>,
    pub lowpass: Option<f64>,
    pub tau: Option<f64>,
    pub squelch_threshold: Option<f64>,
    pub squelch_snr_threshold: Option<f64>,
    /// False: auto_ppm ignores this channel's frequency readings (fork v7.8.0+,
    /// `ppm_reference`). Not valid in scan mode.
    pub ppm_reference: Option<bool>,
    pub disable: Option<bool>,
    pub enabled: Option<bool>,
    pub outputs: Vec<Output>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct ScanChannel {
    pub freqs: Vec<f64>,
    pub labels: Option<Vec<String>>,
    pub modulation: Option<String>,
    pub modulations: Option<Vec<String>>,
    pub bandwidth: Option<NumberOrList>,
    pub ampfactor: Option<NumberOrList>,
    pub afc: Option<f64>,
    pub ctcss: Option<NumberOrList>,
    pub notch: Option<NumberOrList>,
    pub notch_q: Option<NumberOrList>,
    pub highpass: Option<f64>,
    pub lowpass: Option<f64>,
    pub tau: Option<f64>,
    pub squelch_threshold: Option<NumberOrList>,
    pub squelch_snr_threshold: Option<NumberOrList>,
    pub disable: Option<bool>,
    pub enabled: Option<bool>,
    pub outputs: Vec<Output>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct Mixer {
    pub name: String,
    pub disable: Option<bool>,
    pub enabled: Option<bool>,
    pub highpass: Option<f64>,
    pub lowpass: Option<f64>,
    pub reserve_inputs: Option<f64>,
    pub remote_inputs: Option<Vec<MixerRemoteInput>>,
    /// A mixer's own outputs cannot themselves be of type "mixer".
    pub outputs: Vec<Output>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct MixerRemoteInput {
    pub listen_path: String,
    pub stream_id: f64,
    pub ampfactor: Option<f64>,
    pub balance: Option<f64>,
    pub label: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

// Variants are config data edited in place; boxing them would only add noise.
#[allow(clippy::large_enum_variant)]
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, TS)]
#[ts(export)]
#[serde(tag = "type")]
pub enum Output {
    #[serde(rename = "pulse")]
    Pulse(PulseOutput),
    #[serde(rename = "file")]
    File(FileOutput),
    #[serde(rename = "rawfile")]
    RawFile(RawFileOutput),
    #[serde(rename = "icecast")]
    Icecast(IcecastOutput),
    #[serde(rename = "udp_stream")]
    UdpStream(UdpStreamOutput),
    #[serde(rename = "mixer")]
    Mixer(MixerOutput),
    #[serde(rename = "mixer_remote")]
    MixerRemote(MixerRemoteOutput),
    #[serde(rename = "broadcastify_calls")]
    BroadcastifyCalls(BroadcastifyCallsOutput),
}

impl Output {
    pub fn type_name(&self) -> &'static str {
        match self {
            Output::Pulse(_) => "pulse",
            Output::File(_) => "file",
            Output::RawFile(_) => "rawfile",
            Output::Icecast(_) => "icecast",
            Output::UdpStream(_) => "udp_stream",
            Output::Mixer(_) => "mixer",
            Output::MixerRemote(_) => "mixer_remote",
            Output::BroadcastifyCalls(_) => "broadcastify_calls",
        }
    }

    pub fn disable(&self) -> Option<bool> {
        match self {
            Output::Pulse(o) => o.disable,
            Output::File(o) => o.disable,
            Output::RawFile(o) => o.disable,
            Output::Icecast(o) => o.disable,
            Output::UdpStream(o) => o.disable,
            Output::Mixer(o) => o.disable,
            Output::MixerRemote(o) => o.disable,
            Output::BroadcastifyCalls(o) => o.disable,
        }
    }
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct PulseOutput {
    pub server: Option<String>,
    pub sink: Option<String>,
    pub name: Option<String>,
    pub stream_name: Option<String>,
    pub continuous: Option<bool>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct FileOutput {
    pub directory: String,
    pub filename_template: String,
    pub continuous: Option<bool>,
    pub split_on_transmission: Option<bool>,
    pub min_rx_seconds: Option<f64>,
    pub include_freq: Option<bool>,
    pub append: Option<bool>,
    pub dated_subdirectories: Option<bool>,
    pub post_write_script: Option<String>,
    /// RTLSDR-Airband v5.5/v6.3 split-file settings (also on rawfile):
    /// each falls back to the global setting of the same name, and only
    /// takes effect with `split_on_transmission`.
    pub split_min_file_time: Option<f64>,
    pub split_max_file_time: Option<f64>,
    pub split_max_idle_time: Option<f64>,
    pub split_include_transmission_start: Option<bool>,
    pub split_tx_drop_shorter_than: Option<f64>,
    pub rdio_scanner: Option<RdioScannerConfig>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct RdioScannerConfig {
    pub server: String,
    pub port: f64,
    pub use_tls: Option<bool>,
    pub api_key: String,
    pub system_id: Option<f64>,
    pub system_label: Option<String>,
    pub talkgroup_id: f64,
    pub talkgroup_label: Option<String>,
    pub talkgroup_tag: Option<String>,
    pub talkgroup_group: Option<String>,
    pub source_id: Option<f64>,
    pub delete_after_upload: Option<bool>,
    pub timeout_ms: Option<f64>,
    pub max_retries: Option<f64>,
    /// Panel-only: when true the whole block is omitted from the written
    /// .conf, while the values are kept in the JSON model.
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct RawFileOutput {
    pub directory: String,
    pub filename_template: String,
    pub continuous: Option<bool>,
    pub split_on_transmission: Option<bool>,
    pub include_freq: Option<bool>,
    pub append: Option<bool>,
    pub dated_subdirectories: Option<bool>,
    pub split_min_file_time: Option<f64>,
    pub split_max_file_time: Option<f64>,
    pub split_max_idle_time: Option<f64>,
    pub split_include_transmission_start: Option<bool>,
    pub split_tx_drop_shorter_than: Option<f64>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, TS)]
#[ts(export)]
#[serde(rename_all = "snake_case")]
pub enum TlsMode {
    Auto,
    AutoNoPlain,
    Transport,
    Upgrade,
    Disabled,
}

impl TlsMode {
    pub const ALL: [TlsMode; 5] =
        [TlsMode::Auto, TlsMode::AutoNoPlain, TlsMode::Transport, TlsMode::Upgrade, TlsMode::Disabled];

    pub fn as_str(self) -> &'static str {
        match self {
            TlsMode::Auto => "auto",
            TlsMode::AutoNoPlain => "auto_no_plain",
            TlsMode::Transport => "transport",
            TlsMode::Upgrade => "upgrade",
            TlsMode::Disabled => "disabled",
        }
    }
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct IcecastOutput {
    pub server: String,
    pub port: f64,
    pub mountpoint: String,
    pub username: String,
    pub password: String,
    pub name: Option<String>,
    pub genre: Option<String>,
    pub description: Option<String>,
    pub send_scan_freq_tags: Option<bool>,
    pub send_tx_tags: Option<bool>,
    /// With send_tx_tags: the stream title between transmissions (e.g.
    /// "Scanning"); unset or empty clears it. Fork v7.7.0+ (`tx_tag_idle_text`);
    /// rtl_airband refuses it without send_tx_tags = true.
    pub tx_tag_idle_text: Option<String>,
    /// Errors at startup when rtl_airband was built against a libshout
    /// without TLS support (RTLSDR-Airband v6.3).
    pub tls: Option<TlsMode>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct UdpStreamOutput {
    pub dest_address: String,
    /// A port number or a named service, kept as a string either way.
    pub dest_port: String,
    /// 8, 16 or 32.
    pub bit_depth: Option<f64>,
    pub sample_rate: Option<f64>,
    pub continuous: Option<bool>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct MixerOutput {
    pub name: String,
    pub ampfactor: Option<f64>,
    pub balance: Option<f64>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct MixerRemoteOutput {
    pub dest_path: String,
    pub stream_id: f64,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}

/// Uploads each transmission to Broadcastify Calls (fork, `broadcastify_calls`).
#[skip_serializing_none]
#[derive(Debug, Clone, PartialEq, Default, Serialize, Deserialize, TS)]
#[ts(export, optional_fields)]
#[serde(deny_unknown_fields)]
pub struct BroadcastifyCallsOutput {
    pub system_id: f64,
    pub api_key: String,
    pub slot: f64,
    pub bitrate: Option<f64>,
    pub min_call_seconds: Option<f64>,
    pub max_call_seconds: Option<f64>,
    pub max_idle_seconds: Option<f64>,
    pub post_timeout_ms: Option<f64>,
    pub put_timeout_ms: Option<f64>,
    pub endpoint: Option<String>,
    pub disable: Option<bool>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    #[ts(as = "Option<Vec<Setting>>", optional)]
    pub unknown_settings: Vec<Setting>,
}
