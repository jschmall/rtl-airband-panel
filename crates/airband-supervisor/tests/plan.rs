//! Live-apply vs restart predictions, mirroring the fork's reload_diff.

use airband_config::parse_config;
use airband_supervisor::{ApplyMethod, Baseline, ChangePlan, plan_change};

const HEAD: &str = r#"multiple_demod_threads = true; multiple_output_threads = true;
stats_filepath = "/tmp/s.txt"; localtime = true; control_socket_path = "/run/rtl/x.sock";"#;

fn chan(freq: u32, extra: &str) -> String {
    format!(r#"{{ freq = {freq}; {extra} outputs: ( {{ type = "pulse"; }} ); }}"#)
}

fn device(dev_extra: &str, channels: &[String]) -> String {
    format!(
        r#"{{ type = "rtlsdr"; serial = "1"; gain = 29; centerfreq = 151000000; {dev_extra} channels: ( {} ); }}"#,
        channels.join(", ")
    )
}

fn conf(head: &str, devices: &[String], tail: &str) -> String {
    format!("{head}\ndevices: ( {} );\n{tail}", devices.join(", "))
}

fn plan(old: &str, new: &str) -> ChangePlan {
    let (a, n) = (parse_config(old).unwrap(), parse_config(new).unwrap());
    plan_change(&Baseline { started: &a, applied: &a }, &n)
}

fn base_channels() -> Vec<String> {
    vec![chan(151100000, ""), chan(151200000, ""), chan(151300000, "")]
}

#[test]
fn identical_config_is_no_change() {
    let c = conf(HEAD, &[device("", &base_channels())], "");
    assert_eq!(plan(&c, &c).method(), ApplyMethod::NoChange);
}

#[test]
fn spelling_only_differences_are_no_change() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let b = a.replace("multiple_output_threads = true", "multiple_output_threads: TRUE");
    assert_eq!(plan(&a, &b).method(), ApplyMethod::NoChange);
}

#[test]
fn without_a_control_socket_everything_restarts() {
    let head = HEAD.replace(r#"control_socket_path = "/run/rtl/x.sock";"#, "");
    let a = conf(&head, &[device("", &base_channels())], "");
    let b = a.replace("gain = 29", "gain = 30");
    let p = plan(&a, &b);
    assert_eq!(p.method(), ApplyMethod::Restart);
    assert!(p.restart[0].contains("without a control socket"));
}

#[test]
fn global_changes_need_a_restart() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    for (from, to) in [("localtime = true", "localtime = false"), ("/tmp/s.txt", "/tmp/t.txt")] {
        let p = plan(&a, &a.replace(from, to));
        assert_eq!(p.method(), ApplyMethod::Restart, "{to}");
    }
    let p = plan(&a, &a.replace("localtime = true;", "localtime = true; fft_size = 1024;"));
    assert_eq!(p.restart, ["FFT size changed."]);
}

#[test]
fn device_tuning_changes_are_live_on_rtlsdr() {
    let a = conf(HEAD, &[device("correction = 2; bandwidth = 0;", &base_channels())], "");
    let b = a
        .replace("centerfreq = 151000000", "centerfreq = 151050000")
        .replace("gain = 29", "gain = 33.8")
        .replace("correction = 2", "correction = -1")
        .replace("bandwidth = 0", "bandwidth = 350000");
    let p = plan(&a, &b);
    assert_eq!(p.method(), ApplyMethod::Live, "{p:?}");
    assert_eq!(
        p.live,
        [
            "Device 1: Center frequency changes to 151050000 Hz.",
            "Device 1: Gain changes to 33.8 dB.",
            "Device 1: Tuner bandwidth changes to 350000 Hz.",
            "Device 1: Correction changes to -1 ppm."
        ]
    );
    assert!(p.interrupts.is_empty());
}

#[test]
fn sample_rate_is_live_but_interrupts_the_device() {
    let a = conf(HEAD, &[device("sample_rate = 2400000;", &base_channels())], "");
    let p = plan(&a, &a.replace("sample_rate = 2400000", "sample_rate = 2048000"));
    assert_eq!(p.method(), ApplyMethod::Live);
    assert_eq!(p.interrupts.len(), 1);
    // Removing it falls back to the default, which reload_diff never applies.
    let p = plan(&a, &a.replace("sample_rate = 2400000;", ""));
    assert_eq!(p.restart, ["Device 1: Sample rate has no value now."]);
}

#[test]
fn per_driver_setter_support() {
    let miri = conf(HEAD, &[device("", &base_channels()).replace("rtlsdr", "mirisdr")], "");
    let p = plan(&miri, &miri.replace("gain = 29", "gain = 30"));
    assert_eq!(p.restart, ["Device 1: Gain changed. For mirisdr devices, this change needs a restart."]);

    let soapy = conf(HEAD, &[device("correction = 1;", &base_channels()).replace("rtlsdr", "soapysdr")], "");
    let p = plan(&soapy, &soapy.replace("correction = 1", "correction = 2"));
    assert_eq!(p.restart, ["Device 1: Correction changed. For soapysdr devices, this change needs a restart."]);
    let p = plan(&soapy, &soapy.replace("gain = 29", "gain = 31"));
    assert_eq!(p.method(), ApplyMethod::Live);
    let p = plan(&soapy, &soapy.replace("gain = 29", r#"gain = "LNA=10""#));
    assert_eq!(p.method(), ApplyMethod::Restart);
    let p = plan(&soapy, &soapy.replace("gain = 29;", "gain = 29; sample_rate = 2048000;"));
    assert_eq!(p.method(), ApplyMethod::Restart);
}

#[test]
fn float_correction_or_bandwidth_is_not_sent_through_reload_diff() {
    let a = conf(HEAD, &[device("correction = 1;", &base_channels())], "");
    let p = plan(&a, &a.replace("correction = 1", "correction = 1.5"));
    assert_eq!(p.method(), ApplyMethod::Restart);
    assert!(p.restart[0].contains("A value with a decimal part needs a restart."), "{p:?}");
}

#[test]
fn other_device_fields_need_a_restart() {
    let a = conf(HEAD, &[device("buffers = 10;", &base_channels())], "");
    let p = plan(&a, &a.replace("buffers = 10", "buffers = 12").replace(r#"serial = "1""#, r#"serial = "2""#));
    assert_eq!(p.restart, ["Device 1: Serial number changed.", "Device 1: Buffers changed."]);
}

#[test]
fn buffer_size_needs_a_restart() {
    // Fork v7.2.0 reads buffer_size only when the RX thread starts, and
    // reload_diff ignores it.
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let b = conf(HEAD, &[device("buffer_size = 320000;", &base_channels())], "");
    assert_eq!(plan(&a, &b).restart, ["Device 1: USB transfer size changed."]);
    let c = b.replace("buffer_size = 320000", "buffer_size = 128000");
    assert_eq!(plan(&b, &c).restart, ["Device 1: USB transfer size changed."]);
}

#[test]
fn appending_channels_needs_reserve_slots() {
    let mut more = base_channels();
    more.push(chan(151400000, ""));
    let none = conf(HEAD, &[device("", &base_channels())], "");
    let p = plan(&none, &conf(HEAD, &[device("", &more)], ""));
    assert_eq!(
        p.restart,
        [
            "Device 1: the number of necessary channel positions is 1, but the number available is 0. To get more, increase Reserve channels."
        ]
    );

    let reserved = conf(HEAD, &[device("reserve_channels = 2;", &base_channels())], "");
    let p = plan(&reserved, &conf(HEAD, &[device("reserve_channels = 2;", &more)], ""));
    assert_eq!(p.method(), ApplyMethod::Live);
    assert_eq!(p.live, ["Device 1: rtl_airband starts 151.4000 MHz."]);
    assert!(p.interrupts.is_empty());
}

#[test]
fn capacity_comes_from_the_config_the_process_started_with() {
    let mut four = base_channels();
    four.push(chan(151400000, ""));
    let mut five = four.clone();
    five.push(chan(151500000, ""));
    let started = parse_config(&conf(HEAD, &[device("reserve_channels = 1;", &base_channels())], "")).unwrap();
    let applied = parse_config(&conf(HEAD, &[device("reserve_channels = 1;", &four)], "")).unwrap();
    let next = parse_config(&conf(HEAD, &[device("reserve_channels = 1;", &five)], "")).unwrap();
    let p = plan_change(&Baseline { started: &started, applied: &applied }, &next);
    assert_eq!(
        p.restart,
        [
            "Device 1: the number of necessary channel positions is 1, but the number available is 0. To get more, increase Reserve channels."
        ]
    );
}

#[test]
fn editing_a_channel_replaces_it_and_everything_after_it() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let b = a.replacen("freq = 151200000;", "freq = 151200000; ctcss = 100.0;", 1);
    let p = plan(&a, &b);
    assert_eq!(p.method(), ApplyMethod::Live, "{p:?}");
    assert_eq!(
        p.live,
        [
            "Device 1: rtl_airband stops 151.2000 MHz and 151.3000 MHz.",
            "Device 1: rtl_airband starts 151.2000 MHz and 151.3000 MHz."
        ]
    );
    assert_eq!(p.interrupts, ["Device 1: the audio stops on 151.2000 MHz and 151.3000 MHz."]);
}

#[test]
fn removing_the_last_channel_is_live() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let p = plan(&a, &conf(HEAD, &[device("", &base_channels()[..2])], ""));
    assert_eq!(p.live, ["Device 1: rtl_airband removes 151.3000 MHz."]);
    assert_eq!(p.interrupts, ["Device 1: the audio stops on 151.3000 MHz."]);
}

#[test]
fn toggling_enabled_is_a_cheap_live_flip() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let b = a.replacen("freq = 151200000;", "freq = 151200000; enabled = false;", 1);
    let p = plan(&a, &b);
    assert_eq!(p.live, ["Device 1, 151.2000 MHz: changes to Standby."]);
    assert!(p.interrupts.is_empty());
}

#[test]
fn disabling_a_channel_removes_it_from_the_active_list() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let b = a.replacen("freq = 151300000;", "freq = 151300000; disable = true;", 1);
    assert_eq!(plan(&a, &b).live, ["Device 1: rtl_airband removes 151.3000 MHz."]);
}

#[test]
fn hand_written_float_frequencies_differ_from_panel_written_ints() {
    // reload_diff signatures keep literal types: the first panel save of a
    // hand-written file re-creates every channel, and retunes by the
    // truncation error of the float centerfreq.
    let hand = conf(HEAD, &[device("", &[chan(151100000, "")]).replace("freq = 151100000", "freq = 151.1")], "")
        .replace("centerfreq = 151000000", "centerfreq = 128.01");
    // 128.01 * 1e6 is 128009999.99999999 in floating point; the fork truncates it.
    let panel = conf(HEAD, &[device("", &[chan(151100000, "")])], "")
        .replace("centerfreq = 151000000", "centerfreq = 128010000");
    let p = plan(&hand, &panel);
    assert_eq!(p.method(), ApplyMethod::Live, "{p:?}");
    assert!(p.live.contains(&"Device 1: Center frequency changes to 128010000 Hz.".to_string()), "{p:?}");
    assert_eq!(p.interrupts, ["Device 1: the audio stops on 151.1000 MHz."]);
}

#[test]
fn edits_below_float_signature_precision_need_a_restart() {
    let a = conf(HEAD, &[device("", &[chan(1, "notch = 118.0125;")])], "");
    let p = plan(&a, &a.replace("118.0125", "118.0126"));
    assert_eq!(p.method(), ApplyMethod::Restart);
    assert!(p.restart[0].contains("too small to apply without a restart"), "{p:?}");
}

#[test]
fn scan_devices_never_change_channels_live() {
    let scan = |freqs: &str| {
        conf(
            HEAD,
            &[format!(
                r#"{{ type = "rtlsdr"; index = 0; gain = 25; mode = "scan"; channels: ( {{ freqs = ({freqs}); outputs: ( {{ type = "pulse"; }} ); }} ); }}"#
            )],
            "",
        )
    };
    let p = plan(&scan("118000000, 119000000"), &scan("118000000, 119500000"));
    assert_eq!(p.method(), ApplyMethod::Restart);
}

#[test]
fn device_structure_changes_need_a_restart() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let two = conf(HEAD, &[device("", &base_channels()), device("", &base_channels())], "");
    assert_eq!(plan(&a, &two).restart, ["The number of devices changed from 1 to 2."]);
    let disabled = conf(HEAD, &[device("", &base_channels()), device("disable = true;", &base_channels())], "");
    assert_eq!(plan(&a, &disabled).method(), ApplyMethod::NoChange, "a disabled device is invisible to reload_diff");
    assert_eq!(plan(&a, &a.replace(r#"type = "rtlsdr""#, r#"type = "mirisdr""#)).restart, ["Device 1: Type changed."]);
}

#[test]
fn mixers() {
    let mixer = |extra: &str| {
        format!(
            r#"mixers: {{ m: {{ {extra} outputs: ( {{ type = "icecast"; server = "s"; port = 8000; mountpoint = "/m"; username = "u"; password = "p"; }} ); }}; }};"#
        )
    };
    let routed = vec![chan(151100000, "").replace(r#"{ type = "pulse"; }"#, r#"{ type = "mixer"; name = "m"; }"#)];
    let a = conf(HEAD, &[device("", &routed)], &mixer(""));

    let p = plan(&a, &conf(HEAD, &[device("", &routed)], &mixer("enabled = false;")));
    assert_eq!(p.live, ["Mixer \"m\": changes to Standby."]);

    // A mixer's own outputs and filters are outside reload_diff's scope.
    let p = plan(&a, &a.replace("port = 8000", "port = 8001"));
    assert_eq!(p.restart, ["Mixer \"m\": Outputs changed."]);
    let p = plan(&a, &conf(HEAD, &[device("", &routed)], &mixer("lowpass = 3000;")));
    assert_eq!(p.restart, ["Mixer \"m\": Low-pass filter changed."]);

    let p = plan(
        &a,
        &conf(
            HEAD,
            &[device("", &routed)],
            &mixer(r#"remote_inputs: ( { listen_path = "/run/m"; stream_id = 0; } );"#),
        ),
    );
    assert_eq!(p.restart, ["Mixer \"m\": the remote inputs changed."]);
}

#[test]
fn dest_port_int_and_string_are_the_same_setting() {
    // The panel always writes dest_port as a string; rtl_airband reads both.
    let mixer = |port: &str| {
        format!(
            r#"mixers: {{ m: {{ outputs: ( {{ type = "udp_stream"; dest_address = "127.0.0.1"; dest_port = {port}; }} ); }}; }};"#
        )
    };
    let routed = vec![chan(151100000, "").replace(r#"{ type = "pulse"; }"#, r#"{ type = "mixer"; name = "m"; }"#)];
    let a = conf(HEAD, &[device("", &routed)], &mixer("5006"));
    assert_eq!(plan(&a, &conf(HEAD, &[device("", &routed)], &mixer("\"5006\""))).method(), ApplyMethod::NoChange);
    assert_eq!(
        plan(&a, &conf(HEAD, &[device("", &routed)], &mixer("\"5007\""))).restart,
        ["Mixer \"m\": Outputs changed."]
    );
}

// --- auto_ppm (fork v6.6.0) ---

fn plan_started(started: &str, applied: &str, next: &str) -> ChangePlan {
    let (s, a, n) = (parse_config(started).unwrap(), parse_config(applied).unwrap(), parse_config(next).unwrap());
    plan_change(&Baseline { started: &s, applied: &a }, &n)
}

fn ppm_conf(dev_extra: &str) -> String {
    conf(HEAD, &[device(dev_extra, &base_channels())], "")
}

#[test]
fn adding_auto_ppm_needs_a_restart_even_when_off() {
    let a = ppm_conf("correction = 3;");
    let p = plan(&a, &ppm_conf("correction = 3; auto_ppm = false;"));
    assert_eq!(p.restart, ["Device 1: Automatic correction is in standby, but it was off when the instance started."]);
    let p = plan(&a, &ppm_conf("correction = 3; auto_ppm = true;"));
    assert_eq!(p.restart, ["Device 1: Automatic correction is on, but it was off when the instance started."]);
    // Parameters alone do nothing without the key.
    assert_eq!(plan(&a, &ppm_conf("correction = 3; auto_ppm_interval = 60;")).method(), ApplyMethod::NoChange);
}

#[test]
fn toggling_auto_ppm_is_live_once_the_device_started_with_it() {
    let off = ppm_conf("correction = 3; auto_ppm = false;");
    let on = ppm_conf("correction = 3; auto_ppm = true;");
    let p = plan(&off, &on);
    assert_eq!(
        (p.method(), p.live.as_slice()),
        (ApplyMethod::Live, ["Device 1: Automatic correction changes to On.".to_string()].as_slice())
    );

    // Turning it off puts the configured correction back.
    let p = plan(&on, &off);
    assert_eq!(
        p.live,
        [
            "Device 1: Automatic correction changes to Standby.",
            "Device 1: Correction goes back to the value in the config, 3 ppm."
        ]
    );
    // Removing the key means off.
    let p = plan(&on, &ppm_conf("correction = 3;"));
    assert_eq!(p.method(), ApplyMethod::Live, "{p:?}");
    assert_eq!(p.live[0], "Device 1: Automatic correction changes to Standby.");

    // Started with it off, live-applied on since: started decides, applied is the current state.
    let p = plan_started(&off, &on, &off);
    assert_eq!(p.live[0], "Device 1: Automatic correction changes to Standby.");
}

#[test]
fn auto_ppm_parameters_need_a_restart() {
    let a = ppm_conf("correction = 3; auto_ppm = true;");
    for extra in [
        "auto_ppm_interval = 60;",
        "auto_ppm_max_ppm = 50;",
        "auto_ppm_max_step = 2;",
        "auto_ppm_min_voters = 2;",
        "auto_ppm_deadband_hz = 50;",
    ] {
        let p = plan(&a, &ppm_conf(&format!("correction = 3; auto_ppm = true; {extra}")));
        assert_eq!(p.restart, ["Device 1: the settings of Automatic correction changed."], "{extra}");
    }
    // Spelling out a default is no change.
    let p = plan(&a, &ppm_conf("correction = 3; auto_ppm = true; auto_ppm_interval = 30; auto_ppm_max_ppm = 100;"));
    assert_eq!(p.method(), ApplyMethod::NoChange, "{p:?}");
    let p =
        plan(&a, &ppm_conf("correction = 3; auto_ppm = true; auto_ppm_min_voters = 1; auto_ppm_deadband_hz = 100;"));
    assert_eq!(p.method(), ApplyMethod::NoChange, "{p:?}");
}

#[test]
fn correction_while_auto_ppm_is_on() {
    let a = ppm_conf("correction = 3; auto_ppm = true;");
    // Unchanged: left to auto_ppm.
    assert_eq!(plan(&a, &a).method(), ApplyMethod::NoChange);
    // Changed (e.g. "Save to config" writing the learned value): applied, and it becomes the new base.
    let p = plan(&a, &ppm_conf("correction = -7; auto_ppm = true;"));
    assert_eq!(
        (p.method(), p.live.as_slice()),
        (ApplyMethod::Live, ["Device 1: Correction changes to -7 ppm.".to_string()].as_slice())
    );
}

// --- split_tx_drop_shorter_than (upstream #580) ---

#[test]
fn split_tx_drop_follows_the_usual_global_and_channel_rules() {
    let a = conf(HEAD, &[device("", &base_channels())], "");
    let p = plan(&a, &a.replace("localtime = true;", "localtime = true; split_tx_drop_shorter_than = 2.0;"));
    assert_eq!(p.restart, ["Shortest recording to keep changed."]);

    let file = |extra: &str| {
        let out = format!(
            r#"{{ type = "file"; directory = "/tmp"; filename_template = "f"; split_on_transmission = true; {extra} }}"#
        );
        let ch = format!(r#"{{ freq = 151100000; outputs: ( {out} ); }}"#);
        conf(HEAD, &[device("", &[ch, chan(151200000, "")])], "")
    };
    let p = plan(&file(""), &file("split_tx_drop_shorter_than = 1.5;"));
    assert_eq!(p.method(), ApplyMethod::Live, "{p:?}");
    assert!(!p.interrupts.is_empty(), "the channel is re-created: {p:?}");
}

// --- fm_demod ---

#[test]
fn fm_demod_changes_need_a_restart() {
    // Read once at startup; reload_diff neither applies nor reports it.
    let with = |value: &str| conf(&format!("{HEAD} fm_demod = \"{value}\";"), &[device("", &base_channels())], "");
    let without = conf(HEAD, &[device("", &base_channels())], "");
    for (old, new) in [(&without, &with("atan2")), (&with("atan2"), &without), (&with("atan2"), &with("quadri"))] {
        let p = plan(old, new);
        assert_eq!(
            (p.method(), p.restart.as_slice()),
            (ApplyMethod::Restart, &["FM demodulator changed.".to_string()][..])
        );
    }
    assert_eq!(plan(&with("atan2"), &with("atan2")).method(), ApplyMethod::NoChange);

    // A live-applicable edit alongside it doesn't make the change live.
    let p = plan(&without, &with("atan2").replace("gain = 29", "gain = 30"));
    assert_eq!(p.method(), ApplyMethod::Restart);
    assert_eq!(p.live, ["Device 1: Gain changes to 30 dB."]);
}

#[test]
fn text_names_devices_and_channels_as_the_editor_does() {
    // A device that is off still has its number in the editor.
    let off = device("disable = true;", &base_channels());
    let on = |label: &str| device("", &[chan(151100000, &format!("label = \"{label}\";"))]);
    let p = plan(&conf(HEAD, &[off.clone(), on("Tower")], ""), &conf(HEAD, &[off, on("Ground")], ""));
    assert_eq!(
        p.live,
        ["Device 2: rtl_airband stops 151.1000 MHz (Tower).", "Device 2: rtl_airband starts 151.1000 MHz (Ground)."]
    );

    // A long list is counted, not written out.
    let many: Vec<String> = (0..5).map(|i| chan(151100000 + i * 100000, "")).collect();
    let p = plan(&conf(HEAD, &[device("", &many)], ""), &conf(HEAD, &[device("", &many[..1])], ""));
    assert_eq!(p.live, ["Device 1: rtl_airband removes 4 channels, from 151.2000 MHz to the end of the list."]);
}
