//! Parity with the original TypeScript validator (v0.4.110's backend/validate).
//!
//! tests/golden/*.json were recorded from the TS implementation (by
//! v0.4.110's scripts/gen-parity-goldens.mjs) over fixtures/*.conf,
//! airband-config's corpus, and tests/corpus/*.conf, and are now frozen: the
//! TS backend was removed in v0.4.111. The Rust validator must still report
//! exactly the same errors and warnings (severity, code, path, order) for
//! each. The message text is not compared: it was rewritten in ASD-STE100 in
//! v0.6.82, and the goldens keep the TS wording. Add new cases as ordinary tests (see tests/fork_v6.rs).

use std::path::{Path, PathBuf};

use airband_config::parse_config_file;
use airband_validate::{Severity, ValidationResult, validate_config};

/// Inputs whose recorded result no longer applies, each covered by an ordinary test instead.
/// bin-collision*: the fork picks the nearest FFT bin since v7.6.0 (tests/fork_v7_6.rs).
const SUPERSEDED: [&str; 2] = ["bin-collision", "bin-collision-fft-size"];

fn manifest_dir() -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
}

fn inputs() -> Vec<PathBuf> {
    let dirs = [
        manifest_dir().join("../../fixtures"),
        manifest_dir().join("../airband-config/tests/corpus"),
        manifest_dir().join("tests/corpus"),
    ];
    let mut files: Vec<PathBuf> = dirs
        .iter()
        .flat_map(|d| std::fs::read_dir(d).unwrap().map(|e| e.unwrap().path()))
        .filter(|p| p.extension().is_some_and(|e| e == "conf"))
        .collect();
    files.sort();
    files
}

/// A result without its message text, which the goldens no longer match.
fn outline(r: &ValidationResult) -> Vec<(Severity, &str, &str)> {
    r.errors.iter().chain(&r.warnings).map(|i| (i.severity, i.code.as_str(), i.path.as_str())).collect()
}

fn check(input: &Path) -> Result<bool, String> {
    let name = input.file_stem().unwrap().to_string_lossy().to_string();
    if SUPERSEDED.contains(&name.as_str()) {
        return Ok(false);
    }
    let Ok(domain) = parse_config_file(&std::fs::read_to_string(input).unwrap()) else {
        return Ok(false); // parse errors are the parser goldens' business
    };
    let golden_path = manifest_dir().join("tests/golden").join(format!("{name}.json"));
    let golden: ValidationResult = serde_json::from_str(
        &std::fs::read_to_string(&golden_path)
            .map_err(|e| format!("{name}: no golden ({e}); goldens are frozen, add new cases as ordinary tests"))?,
    )
    .unwrap();
    let got = validate_config(&domain);
    if outline(&got) != outline(&golden) {
        let show = |r: &ValidationResult| serde_json::to_string_pretty(r).unwrap();
        return Err(format!("{name}: validation differs\n--- rust\n{}\n--- ts\n{}", show(&got), show(&golden)));
    }
    Ok(true)
}

#[test]
fn matches_typescript_goldens() {
    let mut checked = 0;
    let mut failures = Vec::new();
    for input in inputs() {
        match check(&input) {
            Ok(true) => checked += 1,
            Ok(false) => {}
            Err(e) => failures.push(e),
        }
    }
    assert!(failures.is_empty(), "{} parity failure(s):\n\n{}", failures.len(), failures.join("\n\n"));
    assert!(checked + SUPERSEDED.len() >= 75, "only {checked} inputs checked");
}

#[test]
fn every_golden_has_an_input() {
    let inputs: Vec<String> = inputs().iter().map(|p| p.file_stem().unwrap().to_string_lossy().to_string()).collect();
    for entry in std::fs::read_dir(manifest_dir().join("tests/golden")).unwrap() {
        let stem = entry.unwrap().path().file_stem().unwrap().to_string_lossy().to_string();
        assert!(inputs.contains(&stem), "stale golden {stem}.json has no input .conf");
    }
}
