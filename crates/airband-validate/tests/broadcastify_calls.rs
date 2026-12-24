//! broadcastify_calls outputs: the fork's startup limits, and its feature name.

use airband_validate::{Severity, validate_config, validate_config_for};

const REQUIRED: &str = r#"system_id = 1234; api_key = "made-up-key"; slot = 1;"#;

fn output(settings: &str) -> String {
    // The second output is there because a channel with no output that is on is an error.
    format!(
        r#"outputs: ({{ type = "broadcastify_calls"; {settings} }}, {{ type = "file"; directory = "/tmp"; filename_template = "x"; }});"#
    )
}

fn config(device_and_mixers: &str) -> airband_config::RtlAirbandConfig {
    airband_config::parse_config_file(&format!(
        r#"multiple_demod_threads = true; multiple_output_threads = true; stats_filepath = "/tmp/s"; localtime = true; {device_and_mixers}"#
    ))
    .unwrap()
}

fn channel(settings: &str) -> airband_config::RtlAirbandConfig {
    config(&format!(
        r#"devices: ({{ type = "rtlsdr"; serial = "1"; gain = 29; centerfreq = 120000000; channels: ({{ freq = 119500000; {} }}); }});"#,
        output(settings)
    ))
}

/// (code, last part of the path) of each error.
fn errors(config: &airband_config::RtlAirbandConfig) -> Vec<(String, String)> {
    let errors = validate_config(config).errors.into_iter();
    errors.map(|i| (i.code.to_string(), i.path.rsplit('.').next().unwrap().to_string())).collect()
}

#[test]
fn a_correct_output_has_no_issues() {
    for settings in [
        "",
        "bitrate = 16; min_call_seconds = 0; max_call_seconds = 1; max_idle_seconds = 5; post_timeout_ms = 15000; put_timeout_ms = 180000;",
        r#"bitrate = 32; max_call_seconds = 3600.0; min_call_seconds = 3599.5; max_idle_seconds = 0.1; endpoint = "http://127.0.0.1:1/x";"#,
    ] {
        let result = validate_config(&channel(&format!("{REQUIRED} {settings}")));
        assert!(result.errors.is_empty() && result.warnings.is_empty(), "{settings}: {result:?}");
    }
}

#[test]
fn each_required_value_must_be_there() {
    let got = errors(&channel(r#"system_id = 0; api_key = ""; slot = 0;"#));
    let code = "broadcastify-calls-missing-value".to_string();
    assert_eq!(got, ["system_id", "api_key", "slot"].map(|k| (code.clone(), k.to_string())));
}

#[test]
fn values_that_stop_a_start_are_errors() {
    for (setting, key) in [
        ("bitrate = 24;", "bitrate"),
        ("max_idle_seconds = 0;", "max_idle_seconds"),
        ("max_idle_seconds = 5.1;", "max_idle_seconds"),
        ("max_call_seconds = 0.9;", "max_call_seconds"),
        ("max_call_seconds = 3601;", "max_call_seconds"),
        ("min_call_seconds = -1;", "min_call_seconds"),
        ("min_call_seconds = 600;", "min_call_seconds"),
        ("min_call_seconds = 10; max_call_seconds = 10;", "min_call_seconds"),
        ("post_timeout_ms = 0;", "post_timeout_ms"),
        ("post_timeout_ms = 15001;", "post_timeout_ms"),
        ("put_timeout_ms = 180001;", "put_timeout_ms"),
        (r#"endpoint = "example.org";"#, "endpoint"),
    ] {
        let got = errors(&channel(&format!("{REQUIRED} {setting}")));
        assert_eq!(got, [("broadcastify-calls-invalid-value".to_string(), key.to_string())], "{setting}");
    }
    let got = errors(&channel(&format!("{REQUIRED} post_timeout_ms = 10.5;")));
    assert_eq!(got, [("not-whole-number".to_string(), "post_timeout_ms".to_string())]);
}

#[test]
fn only_a_multichannel_channel_can_have_it() {
    let scan = |settings: &str| {
        config(&format!(
            r#"devices: ({{ type = "rtlsdr"; serial = "1"; gain = 29; mode = "scan"; channels: ({{ freqs = (119500000, 120500000); {} }}); }});"#,
            output(settings)
        ))
    };
    let mixer = |settings: &str| {
        config(&format!(
            r#"mixers: {{ m: {{ {} }}; }};
            devices: ({{ type = "rtlsdr"; serial = "1"; gain = 29; centerfreq = 120000000; channels: ({{ freq = 119500000; outputs: ({{ type = "mixer"; name = "m"; }}); }}); }});"#,
            output(settings)
        ))
    };
    assert_eq!(errors(&scan(REQUIRED))[0].0, "broadcastify-calls-scan-mode");
    assert_eq!(errors(&mixer(REQUIRED))[0].0, "broadcastify-calls-mixer");
    // rtl_airband does not read an output that is off.
    let off = format!("{REQUIRED} bitrate = 24; disable = true;");
    assert!(errors(&scan(&off)).is_empty());
    assert!(errors(&mixer(&off)).is_empty());
    assert!(errors(&channel(&off)).is_empty());
}

#[test]
fn a_build_without_the_function_cannot_start_with_it() {
    let issues = |settings: &str, features: &[&str]| {
        let features: Vec<String> = features.iter().map(|f| f.to_string()).collect();
        let result = validate_config_for(&channel(settings), Some(&features));
        result.errors.into_iter().chain(result.warnings).map(|i| (i.code.to_string(), i.severity)).collect::<Vec<_>>()
    };
    let expected = [("needs-fork-feature".to_string(), Severity::Error)];
    assert_eq!(issues(REQUIRED, &[]), expected);
    assert_eq!(issues(REQUIRED, &["fork", "rdio_scanner"]), expected);
    assert!(issues(REQUIRED, &["fork", "broadcastify_calls"]).is_empty());
    assert!(issues(&format!("{REQUIRED} disable = true;"), &[]).is_empty());
}
